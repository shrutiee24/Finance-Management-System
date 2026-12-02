from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User, ChatMessage
from backend.app.schemas.schemas import ChatMessageCreate, ChatResponse, ChatMessageResponse
from backend.app.services.chatbot_service import ChatbotService

router = APIRouter(prefix="/chat", tags=["AI Finance Assistant"])

@router.post("/message", response_model=ChatResponse)
async def send_chat_message(
    msg_in: ChatMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not msg_in.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
        
    return await ChatbotService.process_user_message(db, current_user.id, msg_in.message.strip())

@router.get("/history", response_model=List[ChatMessageResponse])
def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return db.query(ChatMessage).filter(
        ChatMessage.user_id == current_user.id
    ).order_by(ChatMessage.created_at.asc()).limit(50).all()

@router.delete("/history")
def clear_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return {"message": "Chat history cleared"}
