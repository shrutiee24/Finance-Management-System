from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, RecurringPayment
from backend.app.schemas.schemas import RecurringPaymentCreate, RecurringPaymentResponse

router = APIRouter(prefix="/recurring", tags=["Recurring Payments"])

@router.get("", response_model=List[RecurringPaymentResponse])
def get_recurring_payments(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(RecurringPayment).filter(RecurringPayment.user_id == current_user.id).all()

@router.post("", response_model=RecurringPaymentResponse)
def create_recurring_payment(
    item_in: RecurringPaymentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = RecurringPayment(
        user_id=current_user.id,
        title=item_in.title,
        category=item_in.category,
        amount=item_in.amount,
        frequency=item_in.frequency,
        next_due_date=item_in.next_due_date,
        is_active=item_in.is_active
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec

@router.delete("/{payment_id}")
def delete_recurring_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rec = db.query(RecurringPayment).filter(RecurringPayment.id == payment_id, RecurringPayment.user_id == current_user.id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recurring payment not found")
    db.delete(rec)
    db.commit()
    return {"message": "Recurring payment removed"}
