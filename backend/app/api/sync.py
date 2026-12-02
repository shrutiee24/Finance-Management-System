from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, SyncJob
from backend.app.schemas.schemas import WebhookPayload, SyncJobResponse
from backend.app.services.sync_service import SyncService

router = APIRouter(prefix="/sync", tags=["Bank Synchronization"])

@router.post("/webhook")
def receive_bank_webhook(payload: WebhookPayload, db: Session = Depends(get_db)):
    result = SyncService.process_webhook_transaction(payload.model_dump(), db)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Webhook processing failed"))
    return result

@router.post("/account/{account_id}")
async def poll_account_sync(
    account_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = await SyncService.poll_account_transactions(account_id, current_user.id, db)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("error", "Sync failed"))
    return result

@router.get("/status")
async def get_simulator_status():
    return await SyncService.check_simulator_status()

@router.get("/history", response_model=List[SyncJobResponse])
def get_sync_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(SyncJob).filter(SyncJob.user_id == current_user.id).order_by(SyncJob.created_at.desc()).limit(20).all()
