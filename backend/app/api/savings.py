from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timezone
from decimal import Decimal
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, SavingsGoal, Account
from backend.app.schemas.schemas import (
    SavingsGoalCreate, SavingsGoalUpdate, SavingsGoalDeposit, SavingsGoalResponse
)

router = APIRouter(prefix="/savings", tags=["Savings Goals"])

def enrich_savings_goal(g: SavingsGoal) -> SavingsGoalResponse:
    now = datetime.now(timezone.utc)
    target = Decimal(str(g.target_amount))
    curr = Decimal(str(g.current_amount))
    
    pct = round(float(curr / target * 100), 1) if target > 0 else 0.0

    # Calculate remaining months
    try:
        t_date = datetime.strptime(g.target_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
        months_remaining = max(1, (t_date.year - now.year) * 12 + t_date.month - now.month)
    except Exception:
        months_remaining = 6

    remaining_to_save = max(Decimal("0.00"), target - curr)
    monthly_req = round(remaining_to_save / Decimal(str(months_remaining)), 2)

    is_on_track = (curr >= target) or (pct >= (100.0 / max(1, months_remaining)))

    return SavingsGoalResponse(
        id=g.id,
        user_id=g.user_id,
        title=g.title,
        target_amount=target,
        current_amount=curr,
        target_date=g.target_date,
        category=g.category,
        icon=g.icon,
        color=g.color,
        status="achieved" if curr >= target else g.status,
        progress_percentage=pct,
        monthly_required_savings=monthly_req,
        months_remaining=months_remaining,
        is_on_track=is_on_track,
        created_at=g.created_at
    )

@router.get("", response_model=List[SavingsGoalResponse])
def get_savings_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = db.query(SavingsGoal).filter(SavingsGoal.user_id == current_user.id).all()
    return [enrich_savings_goal(g) for g in goals]

@router.post("", response_model=SavingsGoalResponse)
def create_savings_goal(
    goal_in: SavingsGoalCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = SavingsGoal(
        user_id=current_user.id,
        title=goal_in.title,
        target_amount=goal_in.target_amount,
        current_amount=goal_in.current_amount,
        target_date=goal_in.target_date,
        category=goal_in.category,
        icon=goal_in.icon,
        color=goal_in.color,
        status="in_progress"
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return enrich_savings_goal(goal)

@router.post("/{goal_id}/deposit", response_model=SavingsGoalResponse)
def deposit_to_savings_goal(
    goal_id: int,
    deposit_in: SavingsGoalDeposit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(SavingsGoal).filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")

    # If linked account is provided, deduct funds from account
    if deposit_in.account_id:
        acc = db.query(Account).filter(Account.id == deposit_in.account_id, Account.user_id == current_user.id).first()
        if not acc:
            raise HTTPException(status_code=404, detail="Account not found")
        if Decimal(str(acc.balance)) < deposit_in.amount:
            raise HTTPException(status_code=400, detail="Insufficient account balance for deposit")
        acc.balance = Decimal(str(acc.balance)) - deposit_in.amount

    goal.current_amount = Decimal(str(goal.current_amount)) + deposit_in.amount
    if goal.current_amount >= Decimal(str(goal.target_amount)):
        goal.status = "achieved"

    db.commit()
    db.refresh(goal)
    return enrich_savings_goal(goal)

@router.put("/{goal_id}", response_model=SavingsGoalResponse)
def update_savings_goal(
    goal_id: int,
    update_in: SavingsGoalUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(SavingsGoal).filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")

    if update_in.title is not None:
        goal.title = update_in.title
    if update_in.target_amount is not None:
        goal.target_amount = update_in.target_amount
    if update_in.current_amount is not None:
        goal.current_amount = update_in.current_amount
    if update_in.target_date is not None:
        goal.target_date = update_in.target_date
    if update_in.status is not None:
        goal.status = update_in.status
    if update_in.icon is not None:
        goal.icon = update_in.icon
    if update_in.color is not None:
        goal.color = update_in.color

    db.commit()
    db.refresh(goal)
    return enrich_savings_goal(goal)

@router.delete("/{goal_id}")
def delete_savings_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    goal = db.query(SavingsGoal).filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found")
    db.delete(goal)
    db.commit()
    return {"message": "Savings goal deleted"}
