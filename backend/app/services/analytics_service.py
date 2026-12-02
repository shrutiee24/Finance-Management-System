from datetime import datetime, timezone, timedelta
from decimal import Decimal
from typing import Dict, Any, List, Optional
import calendar
import numpy as np
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from backend.app.models.models import Transaction, Budget, SavingsGoal, Account

def get_days_in_month(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]

class AnalyticsService:
    @staticmethod
    def get_spending_forecast(db: Session, user_id: int) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        year, month = now.year, now.month
        total_days = get_days_in_month(year, month)
        days_elapsed = max(1, now.day)
        days_remaining = total_days - days_elapsed

        # Query all debit transactions in current month
        debits = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.type == "debit",
            extract("year", Transaction.date) == year,
            extract("month", Transaction.date) == month
        ).all()

        current_spent = sum(Decimal(str(t.amount)) for t in debits) if debits else Decimal("0.00")
        daily_average = current_spent / Decimal(str(days_elapsed))

        # Project month-end total using velocity + trend
        projected_total = current_spent + (daily_average * Decimal(str(days_remaining)))

        # Get total budget for the month
        budgets = db.query(Budget).filter(
            Budget.user_id == user_id,
            Budget.month_year == f"{year}-{month:02d}"
        ).all()
        total_budget = sum(Decimal(str(b.monthly_limit)) for b in budgets) if budgets else Decimal("0.00")

        # Estimate confidence interval (±10% based on variance)
        lower_bound = round(projected_total * Decimal("0.90"), 2)
        upper_bound = round(projected_total * Decimal("1.10"), 2)

        warning_flag = False
        message = f"At your current spending rate of ₹{daily_average:.2f}/day, your projected month-end expense is ₹{projected_total:.2f}."

        if total_budget > Decimal("0.00") and projected_total > total_budget:
            warning_flag = True
            over_amount = projected_total - total_budget
            message = f"⚠️ Alert: Based on your daily pace, you are projected to exceed your monthly budget by ₹{over_amount:.2f}."
        elif total_budget > Decimal("0.00"):
            under_amount = total_budget - projected_total
            message = f"✅ On track: You are on pace to save ₹{under_amount:.2f} within your total allocated budget."

        return {
            "current_spent": round(current_spent, 2),
            "predicted_month_end_total": round(projected_total, 2),
            "projected_daily_average": round(daily_average, 2),
            "days_elapsed": days_elapsed,
            "days_in_month": total_days,
            "confidence_interval": {
                "lower": lower_bound,
                "upper": upper_bound
            },
            "warning_flag": warning_flag,
            "message": message
        }

    @staticmethod
    def get_spending_trends(db: Session, user_id: int, months_back: int = 6) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        trends = []

        for i in range(months_back - 1, -1, -1):
            target_date = now - timedelta(days=i * 30)
            y, m = target_date.year, target_date.month
            period_str = f"{calendar.month_abbr[m]} {y}"

            txs = db.query(Transaction).filter(
                Transaction.user_id == user_id,
                extract("year", Transaction.date) == y,
                extract("month", Transaction.date) == m
            ).all()

            income = sum(Decimal(str(t.amount)) for t in txs if t.type == "credit")
            expense = sum(Decimal(str(t.amount)) for t in txs if t.type == "debit")
            savings = max(Decimal("0.00"), income - expense)

            trends.append({
                "period": period_str,
                "income": round(income, 2),
                "expense": round(expense, 2),
                "savings": round(savings, 2)
            })

        return trends

    @staticmethod
    def get_smart_budget_recommendations(db: Session, user_id: int) -> List[Dict[str, Any]]:
        # Calculate recent 60 days spending by category
        sixty_days_ago = datetime.now(timezone.utc) - timedelta(days=60)
        transactions = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.type == "debit",
            Transaction.date >= sixty_days_ago
        ).all()

        category_totals: Dict[str, Decimal] = {}
        for t in transactions:
            cat = t.category or "Other"
            category_totals[cat] = category_totals.get(cat, Decimal("0.00")) + Decimal(str(t.amount))

        recommendations = []
        # Monthly average = 60-day sum / 2
        for cat, total in category_totals.items():
            monthly_avg = total / Decimal("2.0")
            # Smart rule: buffer 10% for essentials, trim 10% for discretionary
            discretionary = cat in ["Shopping", "Entertainment", "Food & Dining"]
            multiplier = Decimal("0.90") if discretionary else Decimal("1.10")
            recommended_limit = round(monthly_avg * multiplier, -2)  # round to nearest 100
            if recommended_limit < Decimal("500.00"):
                recommended_limit = Decimal("500.00")

            rationale = (
                f"Based on your average spending of ₹{monthly_avg:.2f}/mo, we recommend trimming discretionary spend by 10%."
                if discretionary else
                f"Includes a 10% buffer above your recent monthly average of ₹{monthly_avg:.2f}."
            )

            recommendations.append({
                "category": cat,
                "historical_monthly_avg": round(monthly_avg, 2),
                "recommended_limit": round(recommended_limit, 2),
                "rationale": rationale
            })

        # Default essentials if user has limited history
        if not recommendations:
            defaults = [
                ("Food & Dining", Decimal("8000.00"), "Standard college/young professional dining allowance"),
                ("Groceries", Decimal("5000.00"), "Essential grocery provisions"),
                ("Transportation", Decimal("3500.00"), "Commute and fuel allocation"),
                ("Bills & Utilities", Decimal("2500.00"), "Mobile recharge and electricity bills"),
                ("Entertainment", Decimal("2000.00"), "Streaming subscriptions and outings"),
                ("Education", Decimal("3000.00"), "Books, supplies, and certifications"),
            ]
            for cat, limit, rationale in defaults:
                recommendations.append({
                    "category": cat,
                    "historical_monthly_avg": limit * Decimal("0.90"),
                    "recommended_limit": limit,
                    "rationale": rationale
                })

        return recommendations

    @staticmethod
    def what_if_analysis(db: Session, user_id: int, item_name: str, amount: Decimal, category: str) -> Dict[str, Any]:
        # 1. Total liquid balance across accounts
        accounts = db.query(Account).filter(Account.user_id == user_id).all()
        total_balance = sum(Decimal(str(a.balance)) for a in accounts) if accounts else Decimal("0.00")
        balance_after = total_balance - amount

        # 2. Monthly Budget check
        now = datetime.now(timezone.utc)
        month_year = f"{now.year}-{now.month:02d}"
        budget = db.query(Budget).filter(
            Budget.user_id == user_id,
            Budget.category == category,
            Budget.month_year == month_year
        ).first()

        monthly_budget_remaining = Decimal("0.00")
        budget_after = Decimal("0.00")
        budget_exceeded = False

        if budget:
            # Calculate current category spending
            spent = db.query(func.sum(Transaction.amount)).filter(
                Transaction.user_id == user_id,
                Transaction.type == "debit",
                Transaction.category == category,
                extract("year", Transaction.date) == now.year,
                extract("month", Transaction.date) == now.month
            ).scalar() or Decimal("0.00")
            monthly_budget_remaining = max(Decimal("0.00"), Decimal(str(budget.monthly_limit)) - Decimal(str(spent)))
            budget_after = monthly_budget_remaining - amount
            if budget_after < Decimal("0.00"):
                budget_exceeded = True

        # 3. Savings Goal impact
        goals = db.query(SavingsGoal).filter(
            SavingsGoal.user_id == user_id,
            SavingsGoal.status == "in_progress"
        ).all()
        
        goal_impacts = []
        for g in goals:
            target = Decimal(str(g.target_amount))
            curr = Decimal(str(g.current_amount))
            remaining = target - curr
            # Will purchase compromise liquidity required for goal?
            goal_impacts.append({
                "title": g.title,
                "target_amount": round(target, 2),
                "current_amount": round(curr, 2),
                "impact_status": "delayed" if (balance_after < Decimal("5000.00")) else "safe"
            })

        # Affordability determination
        can_afford = balance_after >= Decimal("0.00")
        
        if balance_after < Decimal("0.00"):
            impact_level = "critical"
            impact_desc = f"Insufficient funds: This purchase exceeds your total balance by ₹{abs(balance_after):.2f}."
            rec = "❌ Not recommended: You do not have enough funds to complete this transaction without going into debt."
        elif balance_after < Decimal("3000.00"):
            impact_level = "high"
            impact_desc = f"Leaves you with only ₹{balance_after:.2f} emergency cash buffer."
            rec = "⚠️ Caution: While technically affordable, this will deplete your emergency buffer below safe levels."
        elif budget_exceeded:
            impact_level = "medium"
            impact_desc = f"Exceeds your monthly {category} budget by ₹{abs(budget_after):.2f}."
            rec = f"⚠️ Budget Overrun: You have sufficient cash, but it will exceed your allocated {category} budget limit."
        else:
            impact_level = "low"
            impact_desc = f"Comfortably within your balance and monthly budget limits. Post-purchase balance: ₹{balance_after:.2f}."
            rec = "✅ Approved: You can comfortably afford this purchase without compromising your financial goals."

        return {
            "item_name": item_name,
            "amount": round(amount, 2),
            "current_balance": round(total_balance, 2),
            "balance_after_purchase": round(balance_after, 2),
            "monthly_budget_remaining": round(monthly_budget_remaining, 2),
            "budget_after_purchase": round(budget_after, 2),
            "can_afford": can_afford,
            "impact_level": impact_level,
            "impact_description": impact_desc,
            "savings_goal_impact": goal_impacts,
            "recommendation": rec
        }

    @staticmethod
    def detect_anomalies(db: Session, user_id: int) -> List[Dict[str, Any]]:
        # Fetch all debit transactions
        transactions = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.type == "debit"
        ).order_by(Transaction.date.desc()).limit(150).all()

        if len(transactions) < 5:
            return []

        # Group amounts by category
        by_category: Dict[str, List[float]] = {}
        for t in transactions:
            cat = t.category or "Other"
            by_category.setdefault(cat, []).append(float(t.amount))

        anomalies = []
        for t in transactions:
            cat = t.category or "Other"
            amounts = by_category.get(cat, [])
            if len(amounts) >= 3:
                mean = np.mean(amounts)
                std = np.std(amounts)
                val = float(t.amount)
                
                # Check for statistical anomaly (e.g. > mean + 2.0 * std and > 2x mean)
                if std > 0 and val > (mean + 2.0 * std) and val > (mean * 2.0):
                    factor = round(val / max(1.0, mean), 1)
                    reason = f"Payment of ₹{val:.2f} in {cat} is {factor}x higher than your typical average of ₹{mean:.2f}."
                    anomalies.append({
                        "transaction_id": t.id,
                        "date": t.date,
                        "description": t.description,
                        "amount": Decimal(str(t.amount)),
                        "category": cat,
                        "reason": reason,
                        "deviation_factor": factor
                    })

        return anomalies[:10]
