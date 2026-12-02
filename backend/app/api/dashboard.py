from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import Dict, Any, List
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, Account, Transaction, Budget, SavingsGoal, RecurringPayment
from backend.app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/summary")
def get_dashboard_summary(
    month_year: str = Query(None),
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

    # 1. Connected Accounts & Total Balance
    accounts = db.query(Account).filter(Account.user_id == current_user.id).all()
    total_balance = sum(Decimal(str(a.balance)) for a in accounts) if accounts else Decimal("0.00")
    connected_demo_accounts = sum(1 for a in accounts if a.is_synced or a.sync_source == "simulated")

    # 2. Monthly Transactions
    txs_month = db.query(Transaction).filter(
        Transaction.user_id == current_user.id,
        extract("year", Transaction.date) == y,
        extract("month", Transaction.date) == m
    ).all()

    income = sum(Decimal(str(t.amount)) for t in txs_month if t.type == "credit")
    expenses = sum(Decimal(str(t.amount)) for t in txs_month if t.type == "debit")
    savings = max(Decimal("0.00"), income - expenses)
    savings_rate = round(float(savings / income * 100), 1) if income > 0 else 0.0

    # 3. Monthly Budget Usage
    budgets = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.month_year == target_my
    ).all()
    total_budget_limit = sum(Decimal(str(b.monthly_limit)) for b in budgets) if budgets else Decimal("0.00")
    budget_usage_pct = round(float(expenses / total_budget_limit * 100), 1) if total_budget_limit > 0 else 0.0

    # 4. Expense Distribution by Category
    category_totals: Dict[str, Decimal] = {}
    for t in txs_month:
        if t.type == "debit":
            cat = t.category or "Other"
            category_totals[cat] = category_totals.get(cat, Decimal("0.00")) + Decimal(str(t.amount))

    total_debits = sum(category_totals.values()) if category_totals else Decimal("1.0")
    category_distribution = [
        {
            "category": cat,
            "amount": float(amt),
            "percentage": round(float(amt / total_debits * 100), 1)
        }
        for cat, amt in sorted(category_totals.items(), key=lambda x: x[1], reverse=True)
    ]

    # 5. Recent Transactions (last 8)
    recent_txs = db.query(Transaction).filter(
        Transaction.user_id == current_user.id
    ).order_by(Transaction.date.desc()).limit(8).all()

    recent_list = [
        {
            "id": t.id,
            "account_id": t.account_id,
            "date": t.date.isoformat(),
            "description": t.description,
            "amount": float(t.amount),
            "type": t.type,
            "category": t.category,
            "confidence_score": t.confidence_score,
            "is_categorized_by_ai": t.is_categorized_by_ai
        }
        for t in recent_txs
    ]

    # 6. Spending Trends (last 6 months)
    spending_trends = AnalyticsService.get_spending_trends(db, current_user.id, months_back=6)

    # 7. Savings Goals Progress
    goals = db.query(SavingsGoal).filter(SavingsGoal.user_id == current_user.id).all()
    goals_list = [
        {
            "id": g.id,
            "title": g.title,
            "target_amount": float(g.target_amount),
            "current_amount": float(g.current_amount),
            "progress_percentage": round(float(g.current_amount / g.target_amount * 100), 1) if g.target_amount > 0 else 0.0,
            "color": g.color,
            "status": g.status
        }
        for g in goals
    ]

    # 8. Upcoming Recurring Payments
    upcoming_recurrings = db.query(RecurringPayment).filter(
        RecurringPayment.user_id == current_user.id,
        RecurringPayment.is_active == True
    ).order_by(RecurringPayment.next_due_date.asc()).limit(5).all()

    recurring_list = [
        {
            "id": r.id,
            "title": r.title,
            "category": r.category,
            "amount": float(r.amount),
            "next_due_date": r.next_due_date.isoformat(),
            "frequency": r.frequency
        }
        for r in upcoming_recurrings
    ]

    # 9. AI Insights Generation
    insights = []
    if savings_rate >= 20.0:
        insights.append({
            "type": "positive",
            "icon": "trending-up",
            "title": "Healthy Savings Rate",
            "message": f"Your current savings rate is {savings_rate}%, which exceeds the healthy 20% benchmark."
        })
    elif income > 0 and savings_rate < 10.0:
        insights.append({
            "type": "warning",
            "icon": "alert-circle",
            "title": "Low Monthly Savings Rate",
            "message": f"Your savings rate is {savings_rate}%. Review discretionary spending to build an emergency fund."
        })

    if category_distribution:
        top_cat = category_distribution[0]
        if top_cat["percentage"] > 35.0:
            insights.append({
                "type": "info",
                "icon": "pie-chart",
                "title": f"High {top_cat['category']} Expense",
                "message": f"{top_cat['category']} accounts for {top_cat['percentage']}% of your monthly expenses."
            })

    if budget_usage_pct >= 90.0:
        insights.append({
            "type": "danger",
            "icon": "shield-alert",
            "title": "Budget Near Exhaustion",
            "message": f"You have utilized {budget_usage_pct}% of your allocated monthly budget."
        })

    return {
        "period": target_my,
        "total_balance": float(total_balance),
        "monthly_income": float(income),
        "monthly_expenses": float(expenses),
        "monthly_savings": float(savings),
        "savings_rate": savings_rate,
        "total_budget_limit": float(total_budget_limit),
        "budget_usage_pct": budget_usage_pct,
        "connected_demo_accounts": connected_demo_accounts,
        "category_distribution": category_distribution,
        "recent_transactions": recent_list,
        "spending_trends": spending_trends,
        "savings_goals": goals_list,
        "recurring_payments": recurring_list,
        "ai_insights": insights
    }
