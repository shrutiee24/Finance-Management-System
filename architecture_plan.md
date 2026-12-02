# FinMate AI — System Architecture & Implementation Plan

**Project Title:** AI-Powered Automated Personal Finance Management System  
**Domain:** Artificial Intelligence & Data Science (College CEP Project)  
**Target Currency:** Indian Rupee (₹ INR)

---

## 1. System Architecture Overview

```mermaid
graph TD
    User([User Browser / Mobile]) -->|HTTP / JSON| Frontend[FinMate React Frontend :5173]
    Frontend -->|REST APIs + Polling/SSE| Backend[FinMate AI Backend :8000]
    Frontend -->|Simulation Controls| BankSim[Banking Simulator Service :8001]
    
    subgraph "FinMate AI Core Platform"
        Backend --> DB[(FinMate Database)]
        Backend --> Categorizer[Hybrid AI Categorizer<br/>Rules + TF-IDF ML]
        Backend --> Forecaster[Analytics & Forecast Engine<br/>Month-end trend + Anomaly Detection]
        Backend --> Assistant[FinMate Assistant<br/>Controlled Financial Tools + LLM]
        Backend --> CSVImporter[Bank Statement CSV Parser]
    end

    subgraph "Simulated Banking Ecosystem"
        BankSim --> BankDB[(Simulator Database)]
        BankSim --> TxGen[Synthetic Transaction Generator]
        BankSim -->|Authenticated Webhook| Backend
    end
    
    Backend -->|Incremental Polling / Sync| BankSim
```

---

## 2. Component Directory Layout

- `backend/`: FastAPI application containing authentication, accounts, transactions, categorization ML, analytics, CSV import, and chatbot tools.
- `banking_simulator/`: Standalone FastAPI service managing fictional accounts, synthetic transaction generation, and webhook dispatching.
- `frontend/`: Modern React 19 + TypeScript + Vite + Tailwind CSS application featuring the financial dashboard, banking simulator UI, transactions ledger, statement import, budget planner, savings tracker, AI predictions, and conversational assistant.
- `docs/`: CEP technical report, architecture diagrams, live presentation script, and API references.

---

## 3. Data Flow & Synchronization Strategy

1. **Transaction Simulation**: Demonstrator selects a mock account and submits a transaction or triggers synthetic generation.
2. **Instant Webhook Dispatch**: The simulator notifies `FinMate` via `POST /api/v1/sync/webhook` with a secret signature.
3. **Incremental Polling Fallback**: FinMate periodically polls `GET /api/v1/accounts/{id}/transactions?since_id=...` with an idempotent cursor.
4. **AI Processing**: Transactions are deduplicated by bank reference, categorized via hybrid ML, and evaluated for spending anomalies.
5. **Live UI Refresh**: Financial metrics, category breakdowns, and dashboard charts update automatically.
