from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

class BankAccountResponse(BaseModel):
    id: str
    account_holder_name: str
    bank_name: str
    account_number_masked: str
    account_type: str
    balance: Decimal
    currency: str
    overdraft_allowed: bool
    overdraft_limit: Decimal

    class Config:
        from_attributes = True

class BankTransactionResponse(BaseModel):
    id: int
    bank_account_id: str
    reference_number: str
    timestamp: datetime
    description: str
    amount: Decimal
    type: str
    balance_after: Decimal
    status: str
    synced_to_finmate: bool

    class Config:
        from_attributes = True

class SimulateTransactionRequest(BaseModel):
    bank_account_id: str
    amount: Decimal = Field(..., gt=0)
    type: str = Field(..., pattern="^(debit|credit)$")
    description: str
    payment_mode: Optional[str] = "UPI"  # UPI, IMPS, NEFT, POS, ATM

class GenerateTransactionsRequest(BaseModel):
    bank_account_id: str
    count: int = Field(3, ge=1, le=20)
