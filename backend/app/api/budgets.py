from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List, Optional
from datetime import datetime, timezone
from decimal import Decimal
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, Budget, Transaction
from backend.app.schemas.schemas import BudgetCreate, BudgetUpdate, BudgetResponse

router = APIRouter(prefix="/budgets", tags=["Budgets"])

@router.get("", response_model=List[BudgetResponse])
def get_budgets(
    month_year: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    now = datetime.now(timezone.utc)
    target_my = month_year or f"{now.year}-{now.month:02d}"
    
    parts = target_my.split("-")
    try:
        y, m = int(parts[0]), int(parts[1])
    except Exception:
        y, m = now.year, now.month

    budgets = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.month_year == target_my
    ).all()

    results = []
    for b in budgets:
        # Calculate actual spent for this category in this month
        spent = db.query(func.sum(Transaction.amount)).filter(
            Transaction.user_id == current_user.id,
            Transaction.type == "debit",
            Transaction.category == b.category,
            extract("year", Transaction.date) == y,
            extract("month", Transaction.date) == m
        ).scalar() or Decimal("0.00")

        spent_dec = Decimal(str(spent))
        limit_dec = Decimal(str(b.monthly_limit))
        rem = max(Decimal("0.00"), limit_dec - spent_dec)
        pct = round(float(spent_dec / limit_dec * 100), 1) if limit_dec > 0 else 0.0

        status_val = "normal"
        if spent_dec > limit_dec:
            status_val = "exceeded"
        elif pct >= (b.alert_threshold * 100):
            status_val = "warning"

        results.append(BudgetResponse(
            id=b.id,
            user_id=b.user_id,
            category=b.category,
            monthly_limit=limit_dec,
            month_year=b.month_year,
            alert_threshold=b.alert_threshold,
            spent_amount=spent_dec,
            remaining_amount=rem,
            percentage_used=pct,
            status=status_val,
            created_at=b.created_at
        ))

    return results

@router.post("", response_model=BudgetResponse)
def create_or_update_budget(
    budget_in: BudgetCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    now = datetime.now(timezone.utc)
    target_my = budget_in.month_year or f"{now.year}-{now.month:02d}"

    existing = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == budget_in.category,
        Budget.month_year == target_my
    ).first()

    if existing:
        existing.monthly_limit = budget_in.monthly_limit
        existing.alert_threshold = budget_in.alert_threshold
        db.commit()
        db.refresh(existing)
        b = existing
    else:
        b = Budget(
            user_id=current_user.id,
            category=budget_in.category,
            monthly_limit=budget_in.monthly_limit,
            month_year=target_my,
            alert_threshold=budget_in.alert_threshold
        )
        db.add(b)
        db.commit()
        db.refresh(b)

    # Calculate status
    parts = target_my.split("-")
    y, m = int(parts[0]), int(parts[1])
    spent = db.query(func.sum(Transaction.amount)).filter(
        Transaction.user_id == current_user.id,
        Transaction.type == "debit",
        Transaction.category == b.category,
        extract("year", Transaction.date) == y,
        extract("month", Transaction.date) == m
    ).scalar() or Decimal("0.00")

    spent_dec = Decimal(str(spent))
    limit_dec = Decimal(str(b.monthly_limit))
    rem = max(Decimal("0.00"), limit_dec - spent_dec)
    pct = round(float(spent_dec / limit_dec * 100), 1) if limit_dec > 0 else 0.0

    status_val = "normal"
    if spent_dec > limit_dec:
        status_val = "exceeded"
    elif pct >= (b.alert_threshold * 100):
        status_val = "warning"

    return BudgetResponse(
        id=b.id,
        user_id=b.user_id,
        category=b.category,
        monthly_limit=limit_dec,
        month_year=b.month_year,
        alert_threshold=b.alert_threshold,
        spent_amount=spent_dec,
        remaining_amount=rem,
        percentage_used=pct,
        status=status_val,
        created_at=b.created_at
    )

@router.delete("/{budget_id}")
def delete_budget(
    budget_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    b = db.query(Budget).filter(Budget.id == budget_id, Budget.user_id == current_user.id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.delete(b)
    db.commit()
    return {"message": "Budget deleted successfully"}
