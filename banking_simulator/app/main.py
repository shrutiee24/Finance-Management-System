from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from decimal import Decimal
from banking_simulator.app.core.config import sim_settings
from banking_simulator.app.core.database import sim_engine, SimBase, get_sim_db, SimSessionLocal
from banking_simulator.app.models.models import BankAccount, BankTransaction
from banking_simulator.app.schemas.schemas import (
    BankAccountResponse, BankTransactionResponse, 
    SimulateTransactionRequest, GenerateTransactionsRequest
)
from banking_simulator.app.services.simulator_service import SimulatorService

# Create database tables and seed defaults
SimBase.metadata.create_all(bind=sim_engine)
with SimSessionLocal() as db_session:
    SimulatorService.initialize_default_accounts(db_session)

app = FastAPI(
    title=sim_settings.PROJECT_NAME,
    version=sim_settings.VERSION,
    description="Fictional Banking Simulator for Educational FinTech Integration"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "Banking Simulator API",
        "version": sim_settings.VERSION
    }

@app.get("/api/v1/accounts", response_model=List[BankAccountResponse])
def get_mock_accounts(db: Session = Depends(get_sim_db)):
    return db.query(BankAccount).all()

@app.get("/api/v1/accounts/{account_id}", response_model=BankAccountResponse)
def get_mock_account(account_id: str, db: Session = Depends(get_sim_db)):
    account = db.query(BankAccount).filter(BankAccount.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Bank account not found")
    return account

@app.get("/api/v1/accounts/{account_id}/balance")
def get_mock_balance(account_id: str, db: Session = Depends(get_sim_db)):
    account = db.query(BankAccount).filter(BankAccount.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Bank account not found")
    return {
        "account_id": account.id,
        "balance": float(account.balance),
        "currency": account.currency
    }

@app.get("/api/v1/accounts/{account_id}/transactions", response_model=List[BankTransactionResponse])
def get_mock_transactions(
    account_id: str,
    since_id: Optional[int] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_sim_db)
):
    query = db.query(BankTransaction).filter(BankTransaction.bank_account_id == account_id)
    if since_id:
        query = query.filter(BankTransaction.id > since_id)
    return query.order_by(BankTransaction.id.desc()).limit(limit).all()

@app.post("/api/v1/demo/transactions")
async def simulate_transaction(
    req: SimulateTransactionRequest,
    db: Session = Depends(get_sim_db)
):
    res = await SimulatorService.create_transaction(
        db, 
        bank_account_id=req.bank_account_id,
        amount=req.amount,
        tx_type=req.type,
        description=req.description,
        payment_mode=req.payment_mode or "UPI"
    )
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("error"))
    return res

@app.post("/api/v1/demo/generate-transactions")
async def generate_batch_transactions(
    req: GenerateTransactionsRequest,
    db: Session = Depends(get_sim_db)
):
    txs = await SimulatorService.generate_random_transactions(db, req.bank_account_id, req.count)
    return {
        "success": True,
        "count": len(txs),
        "transactions": txs
    }

@app.post("/api/v1/demo/reset")
def reset_demo_bank(db: Session = Depends(get_sim_db)):
    db.query(BankTransaction).delete()
    db.query(BankAccount).delete()
    db.commit()
    SimulatorService.initialize_default_accounts(db)
    return {"message": "Simulated banking system reset to initial state"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("banking_simulator.app.main:app", host="0.0.0.0", port=8001, reload=True)
