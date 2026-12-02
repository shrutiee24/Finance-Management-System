import os
import re
import json
import calendar
import httpx
from datetime import datetime, timezone, timedelta
from decimal import Decimal
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from backend.app.models.models import Transaction, Budget, SavingsGoal, Account, ChatMessage
from backend.app.core.config import settings

class FinancialTools:
    @staticmethod
    def get_monthly_summary(db: Session, user_id: int) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        y, m = now.year, now.month
        
        txs = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            extract("year", Transaction.date) == y,
            extract("month", Transaction.date) == m
        ).all()

        income = sum(Decimal(str(t.amount)) for t in txs if t.type == "credit")
        expense = sum(Decimal(str(t.amount)) for t in txs if t.type == "debit")
        net_savings = max(Decimal("0.00"), income - expense)
        savings_rate = round((net_savings / income * 100), 1) if income > 0 else 0.0

        accounts = db.query(Account).filter(Account.user_id == user_id).all()
        total_balance = sum(Decimal(str(a.balance)) for a in accounts)

        return {
            "period": f"{now.strftime('%B %Y')}",
            "total_income": float(income),
            "total_expense": float(expense),
            "net_savings": float(net_savings),
            "savings_rate_pct": float(savings_rate),
            "current_liquid_balance": float(total_balance),
            "transaction_count": len(txs)
        }

    @staticmethod
    def get_category_expenses(db: Session, user_id: int) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        debits = db.query(Transaction).filter(
            Transaction.user_id == user_id,
            Transaction.type == "debit",
            extract("year", Transaction.date) == now.year,
            extract("month", Transaction.date) == now.month
        ).all()

        totals: Dict[str, Decimal] = {}
        for t in debits:
            cat = t.category or "Other"
            totals[cat] = totals.get(cat, Decimal("0.00")) + Decimal(str(t.amount))

        sorted_cats = sorted(totals.items(), key=lambda x: x[1], reverse=True)
        total_spent = sum(totals.values()) if totals else Decimal("1.0")

        breakdown = [
            {
                "category": cat,
                "amount": float(amt),
                "share_pct": round(float(amt / total_spent * 100), 1)
            }
            for cat, amt in sorted_cats
        ]

        top_cat = breakdown[0]["category"] if breakdown else "None"
        top_amt = breakdown[0]["amount"] if breakdown else 0.0

        return {
            "month": now.strftime("%B %Y"),
            "highest_spending_category": top_cat,
            "highest_amount": top_amt,
            "category_breakdown": breakdown
        }

    @staticmethod
    def get_budget_status(db: Session, user_id: int) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        month_year = f"{now.year}-{now.month:02d}"

        budgets = db.query(Budget).filter(
            Budget.user_id == user_id,
            Budget.month_year == month_year
        ).all()

        results = []
        for b in budgets:
            spent = db.query(func.sum(Transaction.amount)).filter(
                Transaction.user_id == user_id,
                Transaction.type == "debit",
                Transaction.category == b.category,
                extract("year", Transaction.date) == now.year,
                extract("month", Transaction.date) == now.month
            ).scalar() or Decimal("0.00")
            
            limit = Decimal(str(b.monthly_limit))
            spent_dec = Decimal(str(spent))
            pct = round(float(spent_dec / limit * 100), 1) if limit > 0 else 0.0

            results.append({
                "category": b.category,
                "limit": float(limit),
                "spent": float(spent_dec),
                "remaining": float(max(Decimal("0.00"), limit - spent_dec)),
                "used_percentage": pct,
                "status": "exceeded" if spent_dec > limit else ("warning" if pct >= (b.alert_threshold * 100) else "safe")
            })

        return {"month": month_year, "budgets": results}

    @staticmethod
    def get_savings_progress(db: Session, user_id: int) -> Dict[str, Any]:
        goals = db.query(SavingsGoal).filter(SavingsGoal.user_id == user_id).all()
        results = []
        for g in goals:
            target = Decimal(str(g.target_amount))
            curr = Decimal(str(g.current_amount))
            pct = round(float(curr / target * 100), 1) if target > 0 else 0.0
            results.append({
                "title": g.title,
                "target_amount": float(target),
                "current_amount": float(curr),
                "target_date": g.target_date,
                "progress_pct": pct,
                "status": g.status
            })
        return {"savings_goals": results}

    @staticmethod
    def get_spending_comparison(db: Session, user_id: int) -> Dict[str, Any]:
        now = datetime.now(timezone.utc)
        cur_y, cur_m = now.year, now.month
        prev_date = now - timedelta(days=32)
        prv_y, prv_m = prev_date.year, prev_date.month

        def get_month_expense(y, m):
            return db.query(func.sum(Transaction.amount)).filter(
                Transaction.user_id == user_id,
                Transaction.type == "debit",
                extract("year", Transaction.date) == y,
                extract("month", Transaction.date) == m
            ).scalar() or Decimal("0.00")

        cur_exp = float(get_month_expense(cur_y, cur_m))
        prv_exp = float(get_month_expense(prv_y, prv_m))
        diff = cur_exp - prv_exp
        pct_change = round((diff / prv_exp * 100), 1) if prv_exp > 0 else 0.0

        return {
            "current_month": f"{calendar.month_name[cur_m]} (₹{cur_exp:.2f})",
            "previous_month": f"{calendar.month_name[prv_m]} (₹{prv_exp:.2f})",
            "difference": round(diff, 2),
            "percentage_change": pct_change,
            "direction": "increased" if diff > 0 else "decreased"
        }


class ChatbotService:
    @staticmethod
    async def process_user_message(db: Session, user_id: int, user_query: str) -> Dict[str, Any]:
        lower_q = user_query.lower()
        tools_executed = []

        # Tool 1: Monthly summary
        summary_data = FinancialTools.get_monthly_summary(db, user_id)
        # Tool 2: Category breakdown
        category_data = FinancialTools.get_category_expenses(db, user_id)
        # Tool 3: Budget status
        budget_data = FinancialTools.get_budget_status(db, user_id)
        # Tool 4: Savings progress
        savings_data = FinancialTools.get_savings_progress(db, user_id)
        # Tool 5: Comparison
        comp_data = FinancialTools.get_spending_comparison(db, user_id)

        # Decide which tools are primary based on query
        if any(w in lower_q for w in ["spend", "expense", "summary", "earned", "income", "balance"]):
            tools_executed.append({"name": "get_monthly_summary", "result": summary_data})
        if any(w in lower_q for w in ["category", "food", "travel", "highest", "groceries", "shopping"]):
            tools_executed.append({"name": "get_category_expenses", "result": category_data})
        if any(w in lower_q for w in ["budget", "limit", "afford"]):
            tools_executed.append({"name": "get_budget_status", "result": budget_data})
        if any(w in lower_q for w in ["save", "saving", "goal", "target"]):
            tools_executed.append({"name": "get_savings_progress", "result": savings_data})
        if any(w in lower_q for w in ["compare", "last month", "increase", "trend"]):
            tools_executed.append({"name": "get_spending_comparison", "result": comp_data})

        if not tools_executed:
            tools_executed.append({"name": "get_monthly_summary", "result": summary_data})

        # Try Gemini API if key is present
        if settings.GEMINI_API_KEY:
            try:
                system_prompt = (
                    "You are FinMate Assistant, an expert AI financial advisor for an Indian personal finance platform. "
                    "You provide clear, empowering, and accurate answers formatted in Markdown with Indian Rupee (₹) symbols. "
                    "CRITICAL: Always use the verified real financial tool calculations provided below. Never invent numbers. "
                    "Keep answers concise, actionable, and conversational."
                )
                context_str = f"User Data:\n- Summary: {json.dumps(summary_data)}\n- Categories: {json.dumps(category_data)}\n- Budgets: {json.dumps(budget_data)}\n- Savings: {json.dumps(savings_data)}\n- Comparison: {json.dumps(comp_data)}"
                
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
                payload = {
                    "contents": [{
                        "parts": [
                            {"text": f"{system_prompt}\n\n{context_str}\n\nUser Question: {user_query}"}
                        ]
                    }]
                }
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        reply = data["candidates"][0]["content"]["parts"][0]["text"]
                        return {"reply": reply, "executed_tools": tools_executed}
            except Exception:
                pass  # Fallback to local expert system

        # Deterministic Intelligent Financial Expert System
        reply = ChatbotService._generate_expert_reply(lower_q, summary_data, category_data, budget_data, savings_data, comp_data)

        # Save to database
        db_msg = ChatMessage(
            user_id=user_id,
            role="user",
            content=user_query,
            tool_calls_json=None
        )
        db.add(db_msg)
        db_resp = ChatMessage(
            user_id=user_id,
            role="assistant",
            content=reply,
            tool_calls_json=json.dumps(tools_executed)
        )
        db.add(db_resp)
        db.commit()

        return {
            "reply": reply,
            "executed_tools": tools_executed,
            "created_at": datetime.now(timezone.utc)
        }

    @staticmethod
    def _generate_expert_reply(
        query: str, 
        summary: Dict[str, Any], 
        categories: Dict[str, Any], 
        budgets: Dict[str, Any], 
        savings: Dict[str, Any], 
        comp: Dict[str, Any]
    ) -> str:
        # 1. Total spending / expenses this month
        if any(w in query for w in ["how much", "spend", "expense"]) and not any(w in query for w in ["food", "travel", "compare"]):
            return (
                f"### 💳 Monthly Expense Summary ({summary['period']})\n\n"
                f"- **Total Spent:** ₹{summary['total_expense']:,.2f}\n"
                f"- **Total Income:** ₹{summary['total_income']:,.2f}\n"
                f"- **Net Savings:** ₹{summary['net_savings']:,.2f} ({summary['savings_rate_pct']}% savings rate)\n"
                f"- **Available Liquid Balance:** ₹{summary['current_liquid_balance']:,.2f}\n\n"
                f"Your highest spending category this month is **{categories['highest_spending_category']}** "
                f"at ₹{categories['highest_amount']:,.2f}."
            )

        # 2. Highest category / breakdown
        if "highest" in query or "category" in query or "categories" in query:
            breakdown_lines = "\n".join(
                [f"- **{c['category']}**: ₹{c['amount']:,.2f} ({c['share_pct']}%)" for c in categories['category_breakdown'][:5]]
            )
            return (
                f"### 📊 Spending by Category ({categories['month']})\n\n"
                f"Your highest spending category is **{categories['highest_spending_category']}** with a total of **₹{categories['highest_amount']:,.2f}**.\n\n"
                f"**Top Categories:**\n{breakdown_lines}\n\n"
                f"💡 *Tip: Consider setting a budget limit on {categories['highest_spending_category']} to optimize your monthly savings.*"
            )

        # 3. Category specific queries (e.g. food, travel)
        for cat in ["Food & Dining", "Transportation", "Groceries", "Shopping", "Entertainment", "Bills & Utilities", "Education"]:
            if cat.lower() in query or (cat == "Food & Dining" and "food" in query) or (cat == "Transportation" and "travel" in query):
                cat_info = next((c for c in categories["category_breakdown"] if c["category"] == cat), None)
                amt = cat_info["amount"] if cat_info else 0.0
                share = cat_info["share_pct"] if cat_info else 0.0
                return (
                    f"### 🏷️ Spending on {cat}\n\n"
                    f"You have spent **₹{amt:,.2f}** on **{cat}** this month, which represents **{share}%** of your total monthly expenditure."
                )

        # 4. Compare months
        if "compare" in query or "last month" in query or "increase" in query:
            return (
                f"### 📈 Month-over-Month Spending Comparison\n\n"
                f"- **Current Month:** {comp['current_month']}\n"
                f"- **Previous Month:** {comp['previous_month']}\n"
                f"- **Net Change:** ₹{abs(comp['difference']):,.2f} ({abs(comp['percentage_change'])}% {comp['direction']})\n\n"
                f"{'⚠️ Your spending has increased compared to last month. Check your high-growth categories.' if comp['direction'] == 'increased' else '🎉 Great job! Your spending is lower than last month, boosting your overall savings.'}"
            )

        # 5. Budget status / can I afford
        if "afford" in query or "budget" in query:
            match = re.search(r"(\d+[\d,]*)", query)
            purchase_amt = float(match.group(1).replace(",", "")) if match else None
            
            budget_lines = "\n".join(
                [f"- **{b['category']}**: ₹{b['spent']:,.2f} spent of ₹{b['limit']:,.2f} ({b['used_percentage']}%) — *{b['status'].upper()}*" for b in budgets["budgets"]]
            ) if budgets["budgets"] else "No active budgets defined for this month."

            if purchase_amt:
                can = summary["current_liquid_balance"] >= purchase_amt
                remaining_after = summary["current_liquid_balance"] - purchase_amt
                return (
                    f"### 🛒 Affordability Evaluation (₹{purchase_amt:,.2f})\n\n"
                    f"- **Current Liquid Balance:** ₹{summary['current_liquid_balance']:,.2f}\n"
                    f"- **Estimated Balance After Purchase:** ₹{remaining_after:,.2f}\n"
                    f"- **Status:** {'✅ You can afford this purchase.' if can else '❌ This purchase exceeds your total available balance.'}\n\n"
                    f"{'💡 Ensure this purchase aligns with your discretionary spending allowance.' if remaining_after > 5000 else '⚠️ Caution: This will leave you with a minimal emergency cash reserve.'}"
                )
            else:
                return f"### 🎯 Monthly Budget Status\n\n{budget_lines}"

        # 6. Savings progress
        if "saving" in query or "savings" in query or "goal" in query:
            goal_lines = "\n".join(
                [f"- **{g['title']}**: ₹{g['current_amount']:,.2f} / ₹{g['target_amount']:,.2f} ({g['progress_pct']}%) — Target: {g['target_date']}" for g in savings["savings_goals"]]
            ) if savings["savings_goals"] else "No savings goals registered yet. Create one in the Savings Goals tab!"
            return (
                f"### 💰 Savings & Goal Progress\n\n"
                f"- **Monthly Net Savings:** ₹{summary['net_savings']:,.2f} ({summary['savings_rate_pct']}% of income)\n\n"
                f"**Active Goals:**\n{goal_lines}"
            )

        # Default general response
        return (
            f"### 🤖 FinMate AI Assistant Overview\n\n"
            f"Here is your current financial snapshot for **{summary['period']}**:\n\n"
            f"- **Account Balance:** ₹{summary['current_liquid_balance']:,.2f}\n"
            f"- **Income:** ₹{summary['total_income']:,.2f}\n"
            f"- **Expenses:** ₹{summary['total_expense']:,.2f}\n"
            f"- **Savings Rate:** {summary['savings_rate_pct']}%\n"
            f"- **Top Category:** {categories['highest_spending_category']} (₹{categories['highest_amount']:,.2f})\n\n"
            f"You can ask me questions like:\n"
            f"- *How much did I spend this month?*\n"
            f"- *Which category has my highest spending?*\n"
            f"- *Compare my spending with last month*\n"
            f"- *Can I afford a ₹3,000 purchase?*\n"
            f"- *What is my savings progress?*"
        )
