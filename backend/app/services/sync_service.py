import httpx
from datetime import datetime, timezone
from decimal import Decimal
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from backend.app.models.models import Transaction, Account, SyncJob
from backend.app.core.config import settings
from backend.app.services.categorization_service import categorizer

class SyncService:
    @staticmethod
    def process_webhook_transaction(payload: Dict[str, Any], db: Session) -> Dict[str, Any]:
        # Validate secret
        secret = payload.get("secret")
        if secret != settings.WEBHOOK_SECRET:
            return {"success": False, "error": "Invalid webhook secret"}

        tx_data = payload.get("transaction", {})
        bank_account_id = tx_data.get("bank_account_id")
        bank_tx_id = tx_data.get("bank_transaction_id")
        amount = Decimal(str(tx_data.get("amount", 0)))
        tx_type = tx_data.get("type", "debit")
        description = tx_data.get("description", "Simulated Payment")
        ref_num = tx_data.get("reference_number", f"REF-{bank_tx_id}")

        # Find connected FinMate account
        account = db.query(Account).filter(Account.bank_account_id == bank_account_id).first()
        if not account:
            return {"success": False, "error": f"No account linked to bank_account_id {bank_account_id}"}

        # Check idempotency
        existing = db.query(Transaction).filter(
            Transaction.user_id == account.user_id,
            Transaction.bank_transaction_id == bank_tx_id
        ).first()

        if existing:
            return {"success": True, "status": "duplicate_skipped", "transaction_id": existing.id}

        # AI Categorization
        category, confidence, src = categorizer.categorize(description)

        # Create new transaction
        new_tx = Transaction(
            user_id=account.user_id,
            account_id=account.id,
            bank_transaction_id=bank_tx_id,
            reference_number=ref_num,
            date=datetime.now(timezone.utc),
            description=description,
            raw_description=description,
            amount=amount,
            type=tx_type,
            category=category,
            is_categorized_by_ai=True,
            confidence_score=confidence,
            user_confirmed_category=False
        )
        db.add(new_tx)

        # Adjust FinMate account balance
        if tx_type == "credit":
            account.balance = Decimal(str(account.balance)) + amount
        else:
            account.balance = Decimal(str(account.balance)) - amount
        account.last_synced_at = datetime.now(timezone.utc)

        # Log Sync Job
        sync_job = SyncJob(
            user_id=account.user_id,
            account_id=account.id,
            sync_type="webhook",
            status="success",
            transactions_fetched=1,
            transactions_inserted=1
        )
        db.add(sync_job)
        db.commit()
        db.refresh(new_tx)

        return {
            "success": True,
            "status": "imported",
            "transaction_id": new_tx.id,
            "category": category,
            "account_new_balance": float(account.balance)
        }

    @staticmethod
    async def poll_account_transactions(account_id: int, user_id: int, db: Session) -> Dict[str, Any]:
        account = db.query(Account).filter(Account.id == account_id, Account.user_id == user_id).first()
        if not account:
            return {"success": False, "error": "Account not found"}

        if not account.bank_account_id:
            return {"success": False, "error": "Account is not connected to a simulated bank account"}

        # Query latest bank_transaction_id recorded for cursor
        latest_tx = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.account_id == account_id,
            Transaction.bank_transaction_id.isnot(None)
        ).order_by(Transaction.id.desc()).first()

        last_id = latest_tx.bank_transaction_id if latest_tx else None

        # Fetch from Banking Simulator API
        url = f"{settings.BANKING_SIMULATOR_URL}/api/v1/accounts/{account.bank_account_id}/transactions"
        params = {}
        if last_id:
            params["since_id"] = last_id

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url, params=params)
                if resp.status_code != 200:
                    return {"success": False, "error": f"Banking simulator returned status {resp.status_code}"}
                bank_txs = resp.json()
        except Exception as e:
            return {"success": False, "error": f"Failed to connect to Banking Simulator: {str(e)}"}

        inserted_count = 0
        skipped_count = 0
        balance_delta = Decimal("0.00")

        for b_tx in bank_txs:
            b_id = b_tx.get("id") or b_tx.get("bank_transaction_id")
            # Check duplicate
            dup = db.query(Transaction).filter(
                Transaction.user_id == user_id,
                Transaction.bank_transaction_id == str(b_id)
            ).first()

            if dup:
                skipped_count += 1
                continue

            amt = Decimal(str(b_tx.get("amount", 0)))
            tx_type = b_tx.get("type", "debit")
            desc = b_tx.get("description", "Simulated Transfer")
            
            # AI categorize
            cat, conf, _ = categorizer.categorize(desc)

            # Date parse
            raw_dt = b_tx.get("timestamp") or b_tx.get("date")
            try:
                dt = datetime.fromisoformat(raw_dt.replace("Z", "+00:00")) if raw_dt else datetime.now(timezone.utc)
            except Exception:
                dt = datetime.now(timezone.utc)

            new_tx = Transaction(
                user_id=user_id,
                account_id=account.id,
                bank_transaction_id=str(b_id),
                reference_number=b_tx.get("reference_number", f"REF-{b_id}"),
                date=dt,
                description=desc,
                raw_description=desc,
                amount=amt,
                type=tx_type,
                category=cat,
                is_categorized_by_ai=True,
                confidence_score=conf,
                user_confirmed_category=False
            )
            db.add(new_tx)

            if tx_type == "credit":
                balance_delta += amt
            else:
                balance_delta -= amt
            inserted_count += 1

        account.balance = Decimal(str(account.balance)) + balance_delta
        account.last_synced_at = datetime.now(timezone.utc)

        sync_job = SyncJob(
            user_id=user_id,
            account_id=account_id,
            sync_type="polling",
            status="success",
            transactions_fetched=len(bank_txs),
            transactions_inserted=inserted_count
        )
        db.add(sync_job)
        db.commit()

        return {
            "success": True,
            "account_id": account_id,
            "fetched_count": len(bank_txs),
            "inserted_count": inserted_count,
            "skipped_duplicates": skipped_count,
            "new_balance": float(account.balance)
        }

    @staticmethod
    async def check_simulator_status() -> Dict[str, Any]:
        url = f"{settings.BANKING_SIMULATOR_URL}/health"
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    return {"online": True, "details": resp.json()}
                return {"online": False, "status_code": resp.status_code}
        except Exception as e:
            return {"online": False, "error": str(e)}
