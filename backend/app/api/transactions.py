from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone
from decimal import Decimal
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, Transaction, Account, AIModelCorrection
from backend.app.schemas.schemas import (
    TransactionCreate, TransactionResponse, TransactionCategoryUpdate
)
from backend.app.services.categorization_service import categorizer

router = APIRouter(prefix="/transactions", tags=["Transactions"])

@router.get("", response_model=List[TransactionResponse])
def get_transactions(
    account_id: Optional[int] = None,
    category: Optional[str] = None,
    type: Optional[str] = None,
    search: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)

    if account_id:
        query = query.filter(Transaction.account_id == account_id)
    if category:
        query = query.filter(Transaction.category == category)
    if type:
        query = query.filter(Transaction.type == type)
    if search:
        search_fmt = f"%{search.strip()}%"
        query = query.filter(
            (Transaction.description.ilike(search_fmt)) | 
            (Transaction.category.ilike(search_fmt)) |
            (Transaction.notes.ilike(search_fmt))
        )
    if start_date:
        try:
            sd = datetime.fromisoformat(start_date)
            query = query.filter(Transaction.date >= sd)
        except Exception:
            pass
    if end_date:
        try:
            ed = datetime.fromisoformat(end_date)
            query = query.filter(Transaction.date <= ed)
        except Exception:
            pass

    return query.order_by(Transaction.date.desc()).offset(offset).limit(limit).all()

@router.post("", response_model=TransactionResponse)
def create_transaction(
    tx_in: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    account = db.query(Account).filter(Account.id == tx_in.account_id, Account.user_id == current_user.id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    cat = tx_in.category
    conf = 1.0
    by_ai = False

    if not cat:
        cat, conf, _ = categorizer.categorize(tx_in.description)
        by_ai = True

    tx_date = tx_in.date or datetime.now(timezone.utc)

    new_tx = Transaction(
        user_id=current_user.id,
        account_id=tx_in.account_id,
        date=tx_date,
        description=tx_in.description,
        raw_description=tx_in.raw_description or tx_in.description,
        amount=tx_in.amount,
        type=tx_in.type,
        category=cat,
        is_categorized_by_ai=by_ai,
        confidence_score=conf,
        reference_number=tx_in.reference_number,
        notes=tx_in.notes,
        is_recurring=tx_in.is_recurring,
        bank_transaction_id=tx_in.bank_transaction_id
    )
    db.add(new_tx)

    # Update account balance
    if tx_in.type == "credit":
        account.balance = Decimal(str(account.balance)) + tx_in.amount
    else:
        account.balance = Decimal(str(account.balance)) - tx_in.amount

    db.commit()
    db.refresh(new_tx)
    return new_tx

@router.patch("/{transaction_id}/category", response_model=TransactionResponse)
def update_transaction_category(
    transaction_id: int,
    update_in: TransactionCategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tx = db.query(Transaction).filter(Transaction.id == transaction_id, Transaction.user_id == current_user.id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    old_cat = tx.category
    new_cat = update_in.category

    # Record AI correction if changed
    if old_cat != new_cat:
        correction = AIModelCorrection(
            user_id=current_user.id,
            transaction_id=tx.id,
            raw_description=tx.raw_description or tx.description,
            predicted_category=old_cat,
            corrected_category=new_cat,
            confidence_score=tx.confidence_score
        )
        db.add(correction)

    tx.category = new_cat
    tx.user_confirmed_category = True
    db.commit()
    db.refresh(tx)
    return tx

@router.delete("/{transaction_id}")
def delete_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    tx = db.query(Transaction).filter(Transaction.id == transaction_id, Transaction.user_id == current_user.id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    account = db.query(Account).filter(Account.id == tx.account_id).first()
    if account:
        if tx.type == "credit":
            account.balance = Decimal(str(account.balance)) - Decimal(str(tx.amount))
        else:
            account.balance = Decimal(str(account.balance)) + Decimal(str(tx.amount))

    db.delete(tx)
    db.commit()
    return {"message": "Transaction deleted successfully"}
