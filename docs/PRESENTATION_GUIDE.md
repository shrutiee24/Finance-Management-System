# FinMate AI — College CEP Presentation & Viva Guide

**Project Title:** AI-Powered Automated Personal Finance Management System  
**Department:** Artificial Intelligence and Data Science  
**Target Audience:** Project Guide, External Evaluator, Examination Panel

---

## 1. 2-Minute Elevator Pitch

> *"Traditional personal finance applications suffer from high user abandonment because manual expense logging is tedious, error-prone, and unsustainable. FinMate AI solves this problem by combining an autonomous simulated banking transaction pipeline with machine learning. When a user makes a payment—such as a UPI transfer via Swiggy or Uber—our simulated core banking service dispatches an authenticated webhook to FinMate. Our hybrid AI categorization engine immediately classifies the transaction, updates budget thresholds, recalculates spending burn rates, and notifies the user in real time. FinMate also features an AI assistant that executes controlled database tools rather than hallucinating financial figures, alongside predictive What-If purchase simulations and statistical anomaly detection."*

---

## 2. Key Architectural Innovations to Highlight

### A. Dual-Service Decoupled Architecture
- Point out that **FinMate Backend (Port 8000)** and **Banking Simulator (Port 8001)** are two completely distinct services with separate database schemas.
- Explain that FinMate never touches the bank's internal database directly, reflecting real-world Open Banking standards (like Account Aggregator framework in India / Plaid).

### B. Idempotent Synchronization Pipeline
- Explain how duplicates are prevented:
  1. Each simulated bank transaction carries a unique identifier and reference number (`UPI/SIM/...`).
  2. The webhook and polling handlers enforce idempotency: if `bank_transaction_id` exists in the user's ledger, the transaction is skipped.

### C. Hybrid AI Categorization Pipeline
- **Tier 1 (Deterministic Rule Engine):** Matches high-frequency Indian merchants (Swiggy, Zomato, Uber, Zepto, Blinkit, BESCOM, IRCTC) with 98% confidence.
- **Tier 2 (Machine Learning Classifier):** Scikit-Learn TF-IDF vectorizer (unigrams + bigrams) + Multinomial Logistic Regression model trained on labeled transaction descriptions.
- **Feedback Loop:** If a user corrects a category in the UI, an audit record is stored in `ai_model_corrections` for continuous retraining.

### D. Zero-Hallucination Conversational Assistant
- Evaluators often ask: *"Does your LLM make up numbers?"*
- Answer: *"No. FinMate Assistant uses controlled backend deterministic tools: `get_monthly_summary`, `get_category_expenses`, `get_budget_status`, `get_savings_progress`, and `get_spending_comparison`. The LLM or expert system only interprets the verified calculated output, guaranteeing mathematical consistency."*

---

## 3. Live 5-Minute Demonstration Walkthrough Script

| Step | Action on Screen | What to Say to Evaluators |
|---|---|---|
| **Step 1** | Open `http://localhost:5173` | *"Here is the landing page highlighting our modern fintech UI, built with React, Vite, and Tailwind CSS."* |
| **Step 2** | Click **"Live Demo"** | *"We authenticate as our test persona, Aarav Sharma, using JWT tokens. The dashboard displays live aggregated balances in Indian Rupees (₹), cashflow area charts, category donuts, and AI insight badges."* |
| **Step 3** | Navigate to **Banking Simulator (`/simulator`)** | *"This represents the external simulated core banking engine running independently on port 8001. Notice our demo accounts (HDFC, SBI, ICICI) with current balance ₹67,250."* |
| **Step 4** | Click **"Swiggy Dinner ₹480"** -> **"Simulate & Auto-Sync"** | *"When I click simulate, the bank balance deducts ₹480 and instantly dispatches an authenticated webhook payload to FinMate."* |
| **Step 5** | Point to green toast notification | *"Observe the real-time notification toast confirming that the transaction was ingested by FinMate without any manual user effort."* |
| **Step 6** | Open **Transactions Ledger (`/transactions`)** | *"Here is the newly synchronized transaction at the top of the ledger. Our hybrid AI classified it as 'Food & Dining' with 98% confidence."* |
| **Step 7** | Open **AI Assistant (`/assistant`)** | *"Let's test our AI assistant. I'll click: 'Can I afford a ₹3,000 purchase right now?'. Notice the calculated answer based on actual account balances, and expand the 'Backend Tool Audit' to show the exact SQL calculations executed behind the scenes."* |
| **Step 8** | Open **AI Predictions (`/predictions`)** | *"Finally, our data science analytics include month-end velocity forecasting, anomaly detection (> 2σ from category mean), and a What-If spending simulator to evaluate prospective purchases."* |

---

## 4. Common Viva & Defense Questions

**Q1: How do you handle decimal precision for monetary figures?**  
*Answer:* We avoid floating-point arithmetic errors by utilizing SQLAlchemy `Numeric(14, 2)` mapped to Python's native `Decimal` module for all financial balances and transactions.

**Q2: What machine learning algorithm is used for categorization?**  
*Answer:* We implement a hybrid pipeline: a deterministic regex keyword engine for recognized merchants, combined with a Scikit-Learn TF-IDF vectorizer and Logistic Regression classifier evaluated using precision, recall, and weighted F1-score on a holdout test split.

**Q3: How is data isolated between different users?**  
*Answer:* All REST endpoints require a signed JWT token decoded by our `get_current_user` dependency. Every database query strictly filters by `user_id == current_user.id`, preventing cross-tenant access.

**Q4: How does the system prevent importing duplicate bank transactions?**  
*Answer:* Synchronization is idempotent. Unique bank reference IDs and hash signatures (Date + Amount + Type + Description) are indexed and verified before database insertion in both the webhook pipeline and the CSV importer.
