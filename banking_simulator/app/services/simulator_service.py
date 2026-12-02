import uuid
import random
import httpx
from datetime import datetime, timezone
from decimal import Decimal
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from banking_simulator.app.models.models import BankAccount, BankTransaction
from banking_simulator.app.core.config import sim_settings

PRESET_MERCHANTS = [
    ("UPI-Swiggy Food Order", Decimal("450.00"), "debit"),
    ("UPI-Zomato Gourmet Dinner", Decimal("820.00"), "debit"),
    ("UPI-Uber India Ride", Decimal("340.00"), "debit"),
    ("UPI-Ola Cabs Commute", Decimal("180.00"), "debit"),
    ("UPI-Blinkit 10min Groceries", Decimal("590.00"), "debit"),
    ("UPI-Zepto Fresh Delivery", Decimal("320.00"), "debit"),
    ("Amazon India Shopping", Decimal("1899.00"), "debit"),
    ("BESCOM Online Electricity Recharge", Decimal("1450.00"), "debit"),
    ("College Canteen Lunch & Chai", Decimal("140.00"), "debit"),
    ("Airtel 5G Unlimited Recharge", Decimal("699.00"), "debit"),
    ("Freelance Consulting Stipend", Decimal("8500.00"), "credit"),
    ("Cashback Reward Credit", Decimal("250.00"), "credit"),
]

class SimulatorService:
    @staticmethod
    def initialize_default_accounts(db: Session):
        defaults = [
            BankAccount(
                id="SIM-HDFC-202",
                account_holder_name="Aarav Sharma",
                bank_name="HDFC Bank",
                account_number_masked="•••• 9012",
                account_type="Savings",
                balance=Decimal("68250.00"),
                currency="INR",
                overdraft_allowed=False
            ),
            BankAccount(
                id="SIM-SBI-101",
                account_holder_name="Aarav Sharma",
                bank_name="State Bank of India",
                account_number_masked="•••• 4829",
                account_type="Savings",
                balance=Decimal("45500.00"),
                currency="INR",
                overdraft_allowed=False
            ),
            BankAccount(
                id="SIM-ICICI-303",
                account_holder_name="Aarav Sharma",
                bank_name="ICICI Bank",
                account_number_masked="•••• 3301",
                account_type="Credit Card",
                balance=Decimal("12400.00"),
                currency="INR",
                overdraft_allowed=True,
                overdraft_limit=Decimal("50000.00")
            ),
        ]
        for acc in defaults:
            exists = db.query(BankAccount).filter(BankAccount.id == acc.id).first()
            if not exists:
                db.add(acc)
        db.commit()

    @staticmethod
    async def create_transaction(
        db: Session,
        bank_account_id: str,
        amount: Decimal,
        tx_type: str,
        description: str,
        payment_mode: str = "UPI"
    ) -> Dict[str, Any]:
        account = db.query(BankAccount).filter(BankAccount.id == bank_account_id).with_for_update().first()
        if not account:
            return {"success": False, "error": "Bank account not found"}

        current_balance = Decimal(str(account.balance))

        # Check balance constraint
        if tx_type == "debit":
            available_limit = current_balance
            if account.overdraft_allowed:
                available_limit += Decimal(str(account.overdraft_limit))
            
            if amount > available_limit:
                return {
                    "success": False, 
                    "error": f"Insufficient funds. Current balance: ₹{current_balance:.2f}. Overdraft not permitted."
                }
            new_balance = current_balance - amount
        else:
            new_balance = current_balance + amount

        account.balance = new_balance

        # Generate unique reference
        ref_number = f"{payment_mode}/SIM/{random.randint(10000000, 99999999)}"

        tx = BankTransaction(
            bank_account_id=bank_account_id,
            reference_number=ref_number,
            timestamp=datetime.now(timezone.utc),
            description=description,
            amount=amount,
            type=tx_type,
            balance_after=new_balance,
            status="completed"
        )
        db.add(tx)
        db.commit()
        db.refresh(tx)

        # Trigger webhook dispatch to FinMate backend
        webhook_synced = await SimulatorService.dispatch_webhook(tx)
        if webhook_synced:
            tx.synced_to_finmate = True
            db.commit()

        return {
            "success": True,
            "transaction": {
                "id": tx.id,
                "bank_account_id": tx.bank_account_id,
                "reference_number": tx.reference_number,
                "timestamp": tx.timestamp.isoformat(),
                "description": tx.description,
                "amount": float(tx.amount),
                "type": tx.type,
                "balance_after": float(tx.balance_after),
                "synced_to_finmate": webhook_synced
            }
        }

    @staticmethod
    async def dispatch_webhook(tx: BankTransaction) -> bool:
        payload = {
            "event": "transaction.created",
            "secret": sim_settings.WEBHOOK_SECRET,
            "transaction": {
                "bank_account_id": tx.bank_account_id,
                "bank_transaction_id": str(tx.id),
                "reference_number": tx.reference_number,
                "timestamp": tx.timestamp.isoformat(),
                "description": tx.description,
                "amount": float(tx.amount),
                "type": tx.type,
                "balance_after": float(tx.balance_after)
            }
        }
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                res = await client.post(sim_settings.FINMATE_WEBHOOK_URL, json=payload)
                return res.status_code == 200
        except Exception:
            return False

    @staticmethod
    async def generate_random_transactions(db: Session, bank_account_id: str, count: int = 3) -> List[Dict[str, Any]]:
        created = []
        for _ in range(count):
            item = random.choice(PRESET_MERCHANTS)
            desc, amt, tx_type = item
            # Add slight jitter to amount
            jittered_amt = round(amt * Decimal(str(random.uniform(0.9, 1.2))), 2)
            res = await SimulatorService.create_transaction(db, bank_account_id, jittered_amt, tx_type, desc)
            if res.get("success"):
                created.append(res["transaction"])
        return created
