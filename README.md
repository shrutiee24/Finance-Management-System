# FinMate AI — AI-Powered Automated Personal Finance Management System

> **College CEP Project** — Department of Artificial Intelligence & Data Science  
> **Academic Level:** Final Year Capstone Engineering Project  
> **Currency Support:** Indian Rupee (₹ INR)  
> **Architecture:** Decoupled Microservices (FastAPI Backend + Separate Banking Simulator + React 19 / TypeScript Frontend)

---

## 🌟 Key Highlights

1. **Simulated Core Banking Integration**: Standalone simulated banking service running on port 8001 with fictional Indian bank accounts (HDFC, SBI, ICICI) supporting debit, credit, UPI, and overdraft constraints.
2. **Autonomous Transaction Synchronization**: Transactions created in the Banking Simulator trigger authenticated webhooks and cursor-based incremental polling into FinMate AI with zero manual entry.
3. **Hybrid AI Transaction Categorization**: Deterministic merchant recognition for top Indian platforms (Swiggy, Zomato, Blinkit, Zepto, Uber, Ola, BESCOM, etc.) combined with a Scikit-Learn TF-IDF + Multinomial Logistic Regression machine learning model.
4. **Bank Statement CSV Parser**: Multi-format column auto-detection (DD/MM/YYYY dates, single/dual amount columns) with preview, duplicate detection, and 1-click import. Sample CSV included.
5. **FinMate Assistant (Financial Chatbot)**: Conversational assistant utilizing controlled backend database tools (`get_monthly_summary`, `get_category_expenses`, `get_budget_status`, `get_savings_progress`, `get_spending_comparison`) guaranteeing zero financial hallucinations.
6. **Predictive Analytics & What-If Simulator**: Velocity-based month-end expense forecasting, statistical anomaly detection (> 2σ from category mean), smart budget recommendations, and prospective purchase impact evaluation.

---

## 🏗️ Architecture Diagram

```mermaid
graph TD
    User([User Browser / Mobile]) -->|HTTP / JSON| Frontend[FinMate React Frontend :5173]
    Frontend -->|REST APIs + Polling/SSE| Backend[FinMate AI Backend :8000]
    Frontend -->|Simulation Controls| BankSim[Banking Simulator Service :8001]
    
    subgraph "FinMate AI Core Platform (Port 8000)"
        Backend --> DB[(FinMate Database)]
        Backend --> Categorizer[Hybrid AI Categorizer<br/>Rules + TF-IDF ML Model]
        Backend --> Forecaster[Analytics & Forecast Engine<br/>Month-end trend + Anomaly Detection]
        Backend --> Assistant[FinMate Assistant<br/>Controlled Tools + LLM Adapter]
        Backend --> CSVImporter[Bank Statement CSV Parser]
    end

    subgraph "Simulated Banking Ecosystem (Port 8001)"
        BankSim --> BankDB[(Simulator Database)]
        BankSim --> TxGen[Synthetic Transaction Generator]
        BankSim -->|Authenticated Webhook| Backend
    end
    
    Backend -->|Incremental Polling / Sync| BankSim
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Python**: 3.10+ (tested with Python 3.13)
- **Node.js**: v20+ or v24 LTS with npm

### 1. Database & Seeding Setup
```bash
# Seed realistic synthetic college student & young professional demo data
python -m backend.app.seed_demo
```
*Pre-seeded Demo Credentials:*
- **Email:** `demo@finmate.ai`
- **Password:** `password123`
- *(Alternatively, use the 1-Click "Demo Student Login" button on the login screen)*

### 2. Starting the Services

You can launch all 3 services using the provided startup scripts:

- **Backend:** `start_backend.bat` (or `python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`)
- **Banking Simulator:** `start_simulator.bat` (or `python -m uvicorn banking_simulator.app.main:app --host 0.0.0.0 --port 8001`)
- **Frontend:** `start_frontend.bat` (or `cd frontend && npm run dev -- --host 0.0.0.0 --port 5173`)

### 3. Verify Live Demo End-to-End
Execute the automated test and verification suite:
```bash
# Run backend pytest suite
python -m pytest backend/tests/test_finmate.py -v

# Run live microservice communication verification
python verify_live_demo.py
```

---

## 🎯 Step-by-Step Live CEP Demonstration Flow

1. **Open Application**: Navigate to `http://localhost:5173` and view the modern fintech landing page.
2. **Log In**: Click **"Live Demo"** or **"1-Click CEP Demo Student Login"** to authenticate as Aarav Sharma (`demo@finmate.ai`).
3. **Inspect Dashboard**: View real-time aggregated metrics (Total Balance: ₹125,000+, Income vs. Expenses AreaChart, Category Donut chart, and AI Insight cards).
4. **Open Banking Simulator (`/simulator`)**:
   - Select the fictional account: `HDFC Bank (SIM-HDFC-202)`.
   - Click the preset button **"Swiggy Dinner (₹480)"** or enter a custom UPI payment.
   - Click **"Simulate & Auto-Sync"**.
   - Notice the updated bank balance in the simulator, instant webhook transmission, and the green floating notification toast!
5. **Verify Transactions Ledger (`/transactions`)**:
   - See the newly simulated payment appear at the top of the ledger.
   - Note the AI predicted category `Food & Dining` with `98% AI` confidence.
   - Try changing the category to observe inline correction logging into the AI retraining feedback loop!
6. **Upload Bank Statement CSV (`/import`)**:
   - Download the sample statement CSV via the top right button.
   - Upload `sample_bank_statement.csv`, view the preview table with duplicate detection tags, and confirm the import.
7. **Interact with FinMate Assistant (`/assistant`)**:
   - Ask: *"How much money did I spend this month?"*
   - Ask: *"Can I afford a ₹3,000 purchase right now?"*
   - Expand the **"Backend Tool Audit"** accordion below the response to demonstrate to the evaluators that the AI executed ground-truth SQL and mathematical calculation tools without hallucinating.
8. **Explore AI Predictions (`/predictions`)**:
   - View the Month-End Velocity Trajectory Forecast and 90% confidence interval band.
   - Test a prospective item (e.g., *Mechanical Keyboard ₹4,500*) in the **What-If Purchase Simulator**.
   - Review detected spending anomalies (> 2σ deviation).

---

## 🛡️ Security & Privacy Architecture
- Passwords hashed using cryptographically secure `bcrypt` algorithms.
- Stateless authentication using signed `PyJWT` tokens.
- Cross-user data isolation: every database query strictly scoped to `current_user.id`.
- Simulated banking API isolated with authenticated webhook secret signatures.
- Monetary calculations executed using decimal-safe `Numeric(14, 2)` representations to eliminate floating-point precision drift.
