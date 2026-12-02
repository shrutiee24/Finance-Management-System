import csv
import io
import re
from datetime import datetime, timezone
from decimal import Decimal
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy.orm import Session
from backend.app.models.models import Transaction, Account, CSVImportJob
from backend.app.services.categorization_service import categorizer

SAMPLE_CSV_CONTENT = """Date,Description,Debit,Credit,Balance
01/10/2026,SALARY CREDIT INFOSYS,,75000.00,75000.00
03/10/2026,UPI-SWIGGY-BANGALORE,450.00,,74550.00
04/10/2026,UBER TRIP WHITEFIELD,380.00,,74170.00
05/10/2026,BLINKIT GROCERY PURCHASE,1250.00,,72920.00
07/10/2026,BESCOM ELECTRICITY BILL,2100.00,,70820.00
10/10/2026,NETFLIX INDIA SUBSCRIPTION,649.00,,70171.00
12/10/2026,COLLEGE SEMESTER TUITION,15000.00,,55171.00
14/10/2026,AMAZON INDIA SHOPPING,2499.00,,52672.00
16/10/2026,ZERODHA BROKING SIP,5000.00,,47672.00
18/10/2026,APOLLO PHARMACY MEDICINES,850.00,,46822.00
20/10/2026,ZOMATO DINING OUT,1100.00,,45722.00
"""

def parse_date(date_str: str) -> Optional[datetime]:
    date_str = date_str.strip()
    formats = [
        "%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", 
        "%d/%m/%y", "%m/%d/%Y", "%d %b %Y", "%d-%b-%Y"
    ]
    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None

def clean_amount(val: Any) -> Optional[Decimal]:
    if val is None:
        return None
    val_str = str(val).strip().replace(",", "").replace("₹", "").replace("$", "")
    if not val_str:
        return None
    try:
        return Decimal(val_str)
    except Exception:
        return None

class CSVService:
    @staticmethod
    def get_sample_csv() -> str:
        return SAMPLE_CSV_CONTENT

    @staticmethod
    def preview_csv(file_bytes: bytes, filename: str, db: Session, user_id: int, account_id: int) -> Dict[str, Any]:
        text = file_bytes.decode("utf-8-sig", errors="ignore")
        reader = list(csv.reader(io.StringIO(text)))
        if not reader:
            return {"error": "CSV file is empty"}

        headers = [h.strip() for h in reader[0]]
        header_lower = [h.lower() for h in headers]

        # Auto-detect column indices
        date_idx = next((i for i, h in enumerate(header_lower) if any(k in h for k in ["date", "txndate", "txn date", "time"])), None)
        desc_idx = next((i for i, h in enumerate(header_lower) if any(k in h for k in ["narration", "description", "particulars", "remarks", "detail"])), None)
        debit_idx = next((i for i, h in enumerate(header_lower) if any(k in h for k in ["debit", "withdrawal", "dr"])), None)
        credit_idx = next((i for i, h in enumerate(header_lower) if any(k in h for k in ["credit", "deposit", "cr"])), None)
        amt_idx = next((i for i, h in enumerate(header_lower) if any(k in h for k in ["amount", "txn amt"]) and i not in [debit_idx, credit_idx]), None)

        preview_rows = []
        duplicate_count = 0
        valid_count = 0

        # Query existing transactions for duplicate detection
        existing_txs = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.account_id == account_id
        ).all()
        existing_signatures = set()
        for t in existing_txs:
            d_str = t.date.strftime("%Y-%m-%d")
            existing_signatures.add((d_str, str(t.amount), t.type, t.description.strip().lower()))

        for row_num, row in enumerate(reader[1:], start=2):
            if not any(row):
                continue
            
            # Extract date
            raw_date = row[date_idx] if date_idx is not None and date_idx < len(row) else ""
            parsed_dt = parse_date(raw_date) if raw_date else None
            
            # Extract description
            raw_desc = row[desc_idx] if desc_idx is not None and desc_idx < len(row) else f"Transaction row {row_num}"
            raw_desc = raw_desc.strip()

            # Extract amount & type
            amount = Decimal("0.00")
            tx_type = "debit"

            if debit_idx is not None and debit_idx < len(row) and clean_amount(row[debit_idx]):
                amount = clean_amount(row[debit_idx])
                tx_type = "debit"
            elif credit_idx is not None and credit_idx < len(row) and clean_amount(row[credit_idx]):
                amount = clean_amount(row[credit_idx])
                tx_type = "credit"
            elif amt_idx is not None and amt_idx < len(row) and clean_amount(row[amt_idx]):
                amt = clean_amount(row[amt_idx])
                if amt < 0:
                    amount = abs(amt)
                    tx_type = "debit"
                else:
                    amount = amt
                    tx_type = "credit"

            if not parsed_dt or amount <= Decimal("0.00"):
                continue

            # AI category prediction for preview
            cat, conf, src = categorizer.categorize(raw_desc)

            # Duplicate check
            d_str = parsed_dt.strftime("%Y-%m-%d")
            sig = (d_str, str(amount), tx_type, raw_desc.lower())
            is_duplicate = sig in existing_signatures

            if is_duplicate:
                duplicate_count += 1
            else:
                valid_count += 1

            preview_rows.append({
                "row_number": row_num,
                "date": parsed_dt.isoformat(),
                "description": raw_desc,
                "amount": float(amount),
                "type": tx_type,
                "category": cat,
                "confidence_score": conf,
                "is_duplicate": is_duplicate
            })

        return {
            "filename": filename,
            "total_detected_rows": len(preview_rows),
            "valid_new_rows": valid_count,
            "duplicate_rows": duplicate_count,
            "headers": headers,
            "rows": preview_rows
        }

    @staticmethod
    def execute_import(
        file_bytes: bytes, 
        filename: str, 
        db: Session, 
        user_id: int, 
        account_id: int,
        approved_rows: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user_id).first()
        if not account:
            return {"error": "Target account not found"}

        # If approved_rows is passed from frontend preview confirmation
        if not approved_rows:
            preview = CSVService.preview_csv(file_bytes, filename, db, user_id, account_id)
            approved_rows = preview.get("rows", [])

        imported_count = 0
        skipped_duplicates = 0
        balance_change = Decimal("0.00")

        for item in approved_rows:
            if item.get("is_duplicate"):
                skipped_duplicates += 1
                continue

            dt = datetime.fromisoformat(item["date"].replace("Z", "+00:00"))
            amt = Decimal(str(item["amount"]))
            tx_type = item["type"]
            cat = item.get("category", "Other")
            conf = float(item.get("confidence_score", 0.95))

            new_tx = Transaction(
                user_id=user_id,
                account_id=account_id,
                date=dt,
                description=item["description"],
                raw_description=item["description"],
                amount=amt,
                type=tx_type,
                category=cat,
                is_categorized_by_ai=True,
                confidence_score=conf,
                user_confirmed_category=False
            )
            db.add(new_tx)

            if tx_type == "credit":
                balance_change += amt
            else:
                balance_change -= amt

            imported_count += 1

        # Update account balance
        account.balance = Decimal(str(account.balance)) + balance_change
        account.last_synced_at = datetime.now(timezone.utc)
        
        # Record import job
        job = CSVImportJob(
            user_id=user_id,
            account_id=account_id,
            filename=filename,
            total_rows=len(approved_rows),
            imported_rows=imported_count,
            duplicate_rows=skipped_duplicates,
            failed_rows=0,
            status="completed"
        )
        db.add(job)
        db.commit()

        return {
            "success": True,
            "filename": filename,
            "total_processed": len(approved_rows),
            "imported_count": imported_count,
            "skipped_duplicates": skipped_duplicates,
            "account_new_balance": float(account.balance)
        }
