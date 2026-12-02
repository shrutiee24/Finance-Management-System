from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from decimal import Decimal

# --- User & Auth Schemas ---
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None


# --- Account Schemas ---
class AccountCreate(BaseModel):
    account_name: str
    bank_name: str
    account_number_masked: str
    account_type: str = "Savings"
    balance: Decimal = Decimal("0.00")
    currency: str = "INR"
    is_synced: bool = False
    sync_source: str = "manual"
    bank_account_id: Optional[str] = None

class AccountUpdate(BaseModel):
    account_name: Optional[str] = None
    bank_name: Optional[str] = None
    account_type: Optional[str] = None
    balance: Optional[Decimal] = None
    is_synced: Optional[bool] = None
    bank_account_id: Optional[str] = None

class AccountResponse(BaseModel):
    id: int
    user_id: int
    account_name: str
    bank_name: str
    account_number_masked: str
    account_type: str
    balance: Decimal
    currency: str
    is_synced: bool
    sync_source: str
    bank_account_id: Optional[str] = None
    last_synced_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Transaction Schemas ---
class TransactionCreate(BaseModel):
    account_id: int
    date: Optional[datetime] = None
    description: str
    raw_description: Optional[str] = None
    amount: Decimal
    type: str  # debit or credit
    category: Optional[str] = None
    reference_number: Optional[str] = None
    notes: Optional[str] = None
    is_recurring: bool = False
    bank_transaction_id: Optional[str] = None

class TransactionCategoryUpdate(BaseModel):
    category: str

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    account_id: int
    bank_transaction_id: Optional[str] = None
    reference_number: Optional[str] = None
    date: datetime
    description: str
    raw_description: Optional[str] = None
    amount: Decimal
    type: str
    category: str
    is_categorized_by_ai: bool
    confidence_score: float
    user_confirmed_category: bool
    is_anomaly: bool
    anomaly_reason: Optional[str] = None
    notes: Optional[str] = None
    is_recurring: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Budget Schemas ---
class BudgetCreate(BaseModel):
    category: str
    monthly_limit: Decimal
    month_year: Optional[str] = None  # defaults to current YYYY-MM
    alert_threshold: float = 0.80

class BudgetUpdate(BaseModel):
    monthly_limit: Optional[Decimal] = None
    alert_threshold: Optional[float] = None

class BudgetResponse(BaseModel):
    id: int
    user_id: int
    category: str
    monthly_limit: Decimal
    month_year: str
    alert_threshold: float
    spent_amount: Decimal = Decimal("0.00")
    remaining_amount: Decimal = Decimal("0.00")
    percentage_used: float = 0.0
    status: str = "normal"  # normal, warning, exceeded
    created_at: datetime

    class Config:
        from_attributes = True


# --- Savings Goal Schemas ---
class SavingsGoalCreate(BaseModel):
    title: str
    target_amount: Decimal
    current_amount: Decimal = Decimal("0.00")
    target_date: str
    category: str = "General Savings"
    icon: str = "piggy-bank"
    color: str = "#10B981"

class SavingsGoalUpdate(BaseModel):
    title: Optional[str] = None
    target_amount: Optional[Decimal] = None
    current_amount: Optional[Decimal] = None
    target_date: Optional[str] = None
    status: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None

class SavingsGoalDeposit(BaseModel):
    amount: Decimal
    account_id: Optional[int] = None

class SavingsGoalResponse(BaseModel):
    id: int
    user_id: int
    title: str
    target_amount: Decimal
    current_amount: Decimal
    target_date: str
    category: str
    icon: str
    color: str
    status: str
    progress_percentage: float = 0.0
    monthly_required_savings: Decimal = Decimal("0.00")
    months_remaining: int = 0
    is_on_track: bool = True
    created_at: datetime

    class Config:
        from_attributes = True


# --- Recurring Payments Schemas ---
class RecurringPaymentCreate(BaseModel):
    title: str
    category: str
    amount: Decimal
    frequency: str = "monthly"
    next_due_date: datetime
    is_active: bool = True

class RecurringPaymentResponse(BaseModel):
    id: int
    user_id: int
    title: str
    category: str
    amount: Decimal
    frequency: str
    next_due_date: datetime
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Sync & Webhook Schemas ---
class WebhookTransaction(BaseModel):
    bank_account_id: str
    bank_transaction_id: str
    reference_number: Optional[str] = None
    timestamp: datetime
    description: str
    amount: Decimal
    type: str  # debit or credit
    balance_after: Optional[Decimal] = None

class WebhookPayload(BaseModel):
    event: str  # e.g., "transaction.created"
    secret: str
    transaction: WebhookTransaction

class SyncJobResponse(BaseModel):
    id: int
    sync_type: str
    status: str
    transactions_fetched: int
    transactions_inserted: int
    error_message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- AI & Analytics Schemas ---
class AICategorizeRequest(BaseModel):
    description: str

class AICategorizeResponse(BaseModel):
    description: str
    category: str
    confidence_score: float
    source: str  # "rules" or "ml_model"

class SpendForecastResponse(BaseModel):
    current_spent: Decimal
    predicted_month_end_total: Decimal
    projected_daily_average: Decimal
    days_elapsed: int
    days_in_month: int
    confidence_interval: Dict[str, Decimal]
    warning_flag: bool
    message: str

class SpendTrendItem(BaseModel):
    period: str
    income: Decimal
    expense: Decimal
    savings: Decimal

class WhatIfRequest(BaseModel):
    item_name: str
    amount: Decimal
    category: str = "Shopping"

class WhatIfResponse(BaseModel):
    item_name: str
    amount: Decimal
    current_balance: Decimal
    balance_after_purchase: Decimal
    monthly_budget_remaining: Decimal
    budget_after_purchase: Decimal
    can_afford: bool
    impact_level: str  # low, medium, high, critical
    impact_description: str
    savings_goal_impact: List[Dict[str, Any]]
    recommendation: str

class AnomalyItem(BaseModel):
    transaction_id: int
    date: datetime
    description: str
    amount: Decimal
    category: str
    reason: str
    deviation_factor: float


# --- Chatbot Schemas ---
class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    tool_calls_json: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    reply: str
    executed_tools: List[Dict[str, Any]] = []
    created_at: datetime
