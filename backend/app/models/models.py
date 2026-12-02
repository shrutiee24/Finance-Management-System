from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Boolean, Numeric, Float, 
    DateTime, ForeignKey, Text, UniqueConstraint, Index
)
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

def utcnow():
    return datetime.now(timezone.utc)

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
    
    accounts = relationship("Account", back_populates="user", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="user", cascade="all, delete-orphan")
    budgets = relationship("Budget", back_populates="user", cascade="all, delete-orphan")
    savings_goals = relationship("SavingsGoal", back_populates="user", cascade="all, delete-orphan")
    recurring_payments = relationship("RecurringPayment", back_populates="user", cascade="all, delete-orphan")
    sync_jobs = relationship("SyncJob", back_populates="user", cascade="all, delete-orphan")
    chat_messages = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")


class Account(Base):
    __tablename__ = "accounts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    account_name = Column(String(100), nullable=False)
    bank_name = Column(String(100), nullable=False)
    account_number_masked = Column(String(50), nullable=False)
    account_type = Column(String(50), default="Savings")  # Savings, Checking, Credit Card, Wallet
    balance = Column(Numeric(14, 2), default=0.00, nullable=False)
    currency = Column(String(10), default="INR")
    is_synced = Column(Boolean, default=False)
    sync_source = Column(String(50), default="manual")  # simulated, manual, csv
    bank_account_id = Column(String(100), nullable=True, index=True)  # link to simulator account ID
    last_synced_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account", cascade="all, delete-orphan")


class Transaction(Base):
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False, index=True)
    
    bank_transaction_id = Column(String(120), nullable=True, index=True)  # External/Sim ID for idempotency
    reference_number = Column(String(120), nullable=True)
    
    date = Column(DateTime, nullable=False, default=utcnow, index=True)
    description = Column(String(255), nullable=False)
    raw_description = Column(String(500), nullable=True)
    
    amount = Column(Numeric(14, 2), nullable=False)
    type = Column(String(20), nullable=False)  # debit or credit
    category = Column(String(100), nullable=False, default="Other", index=True)
    
    is_categorized_by_ai = Column(Boolean, default=False)
    confidence_score = Column(Float, default=1.0)
    user_confirmed_category = Column(Boolean, default=False)
    
    is_anomaly = Column(Boolean, default=False)
    anomaly_reason = Column(String(255), nullable=True)
    
    notes = Column(Text, nullable=True)
    is_recurring = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="transactions")
    account = relationship("Account", back_populates="transactions")
    
    __table_args__ = (
        Index("idx_user_bank_tx", "user_id", "bank_transaction_id"),
    )


class Budget(Base):
    __tablename__ = "budgets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(100), nullable=False)
    monthly_limit = Column(Numeric(14, 2), nullable=False)
    month_year = Column(String(10), nullable=False, default=lambda: utcnow().strftime("%Y-%m"))  # e.g., "2026-10"
    alert_threshold = Column(Float, default=0.80)  # notify at 80% usage
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="budgets")
    
    __table_args__ = (
        UniqueConstraint("user_id", "category", "month_year", name="uq_user_category_month"),
    )


class SavingsGoal(Base):
    __tablename__ = "savings_goals"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    target_amount = Column(Numeric(14, 2), nullable=False)
    current_amount = Column(Numeric(14, 2), default=0.00, nullable=False)
    target_date = Column(String(30), nullable=False)  # "YYYY-MM-DD"
    category = Column(String(100), default="General Savings")
    icon = Column(String(50), default="piggy-bank")
    color = Column(String(30), default="#10B981")
    status = Column(String(30), default="in_progress")  # in_progress, achieved, paused
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="savings_goals")


class RecurringPayment(Base):
    __tablename__ = "recurring_payments"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    category = Column(String(100), nullable=False)
    amount = Column(Numeric(14, 2), nullable=False)
    frequency = Column(String(50), default="monthly")  # monthly, quarterly, annual
    next_due_date = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="recurring_payments")


class SyncJob(Base):
    __tablename__ = "sync_jobs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id", ondelete="CASCADE"), nullable=True)
    sync_type = Column(String(50), nullable=False)  # webhook, polling, manual
    status = Column(String(50), default="success")   # success, failed, skipped
    transactions_fetched = Column(Integer, default=0)
    transactions_inserted = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="sync_jobs")


class CSVImportJob(Base):
    __tablename__ = "csv_import_jobs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    total_rows = Column(Integer, default=0)
    imported_rows = Column(Integer, default=0)
    duplicate_rows = Column(Integer, default=0)
    failed_rows = Column(Integer, default=0)
    status = Column(String(50), default="completed")
    report_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AIModelCorrection(Base):
    __tablename__ = "ai_model_corrections"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="CASCADE"), nullable=True)
    raw_description = Column(String(500), nullable=False)
    predicted_category = Column(String(100), nullable=False)
    corrected_category = Column(String(100), nullable=False)
    confidence_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=utcnow)


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user, assistant, system
    content = Column(Text, nullable=False)
    tool_calls_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow)
    
    user = relationship("User", back_populates="chat_messages")
