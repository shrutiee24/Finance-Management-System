from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from decimal import Decimal
from datetime import datetime, timezone
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, Account
from backend.app.schemas.schemas import AccountCreate, AccountUpdate, AccountResponse

router = APIRouter(prefix="/accounts", tags=["Financial Accounts"])

@router.get("", response_model=List[AccountResponse])
def get_accounts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Account).filter(Account.user_id == current_user.id).all()

@router.post("", response_model=AccountResponse)
def create_account(account_in: AccountCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = Account(
        user_id=current_user.id,
        account_name=account_in.account_name,
        bank_name=account_in.bank_name,
        account_number_masked=account_in.account_number_masked,
        account_type=account_in.account_type,
        balance=account_in.balance,
        currency=account_in.currency,
        is_synced=account_in.is_synced,
        sync_source=account_in.sync_source,
        bank_account_id=account_in.bank_account_id,
        last_synced_at=datetime.now(timezone.utc) if account_in.is_synced else None
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    return account

@router.get("/{account_id}", response_model=AccountResponse)
def get_account(account_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id, Account.user_id == current_user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account

@router.put("/{account_id}", response_model=AccountResponse)
def update_account(account_id: int, update_in: AccountUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id, Account.user_id == current_user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    
    if update_in.account_name is not None:
        account.account_name = update_in.account_name
    if update_in.bank_name is not None:
        account.bank_name = update_in.bank_name
    if update_in.account_type is not None:
        account.account_type = update_in.account_type
    if update_in.balance is not None:
        account.balance = update_in.balance
    if update_in.is_synced is not None:
        account.is_synced = update_in.is_synced
    if update_in.bank_account_id is not None:
        account.bank_account_id = update_in.bank_account_id

    db.commit()
    db.refresh(account)
    return account

@router.delete("/{account_id}")
def delete_account(account_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id, Account.user_id == current_user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    db.delete(account)
    db.commit()
    return {"message": "Account successfully deleted"}
