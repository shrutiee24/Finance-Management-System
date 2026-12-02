from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, Numeric, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from banking_simulator.app.core.database import SimBase

def utcnow():
    return datetime.now(timezone.utc)

class BankAccount(SimBase):
    __tablename__ = "bank_accounts"

    id = Column(String(50), primary_key=True)  # e.g., "SIM-HDFC-202"
    account_holder_name = Column(String(100), nullable=False)
    bank_name = Column(String(100), nullable=False)
    account_number_masked = Column(String(50), nullable=False)
    account_type = Column(String(50), default="Savings")
    balance = Column(Numeric(14, 2), nullable=False, default=50000.00)
    currency = Column(String(10), default="INR")
    overdraft_allowed = Column(Boolean, default=False)
    overdraft_limit = Column(Numeric(14, 2), default=0.00)
    created_at = Column(DateTime, default=utcnow)

    transactions = relationship("BankTransaction", back_populates="account", cascade="all, delete-orphan")


class BankTransaction(SimBase):
    __tablename__ = "bank_transactions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    bank_account_id = Column(String(50), ForeignKey("bank_accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    reference_number = Column(String(100), unique=True, index=True, nullable=False)
    timestamp = Column(DateTime, default=utcnow, index=True)
    description = Column(String(255), nullable=False)
    amount = Column(Numeric(14, 2), nullable=False)
    type = Column(String(20), nullable=False)  # debit or credit
    balance_after = Column(Numeric(14, 2), nullable=False)
    status = Column(String(50), default="completed")
    synced_to_finmate = Column(Boolean, default=False)

    account = relationship("BankAccount", back_populates="transactions")
