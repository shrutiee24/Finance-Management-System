from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from fastapi.responses import Response
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from pydantic import BaseModel
import json
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User
from backend.app.services.csv_service import CSVService

router = APIRouter(prefix="/csv", tags=["Bank Statement CSV Import"])

class ConfirmImportPayload(BaseModel):
    account_id: int
    filename: str
    approved_rows: List[Dict[str, Any]]

@router.get("/sample")
def download_sample_csv():
    csv_text = CSVService.get_sample_csv()
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=sample_bank_statement.csv"}
    )

@router.post("/preview")
async def preview_statement(
    account_id: int = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:  # 5MB limit
        raise HTTPException(status_code=400, detail="File size exceeds maximum 5MB limit")

    preview = CSVService.preview_csv(content, file.filename, db, current_user.id, account_id)
    if "error" in preview:
        raise HTTPException(status_code=400, detail=preview["error"])
        
    return preview

@router.post("/confirm")
def confirm_statement_import(
    payload: ConfirmImportPayload,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    res = CSVService.execute_import(
        file_bytes=b"",
        filename=payload.filename,
        db=db,
        user_id=current_user.id,
        account_id=payload.account_id,
        approved_rows=payload.approved_rows
    )
    if "error" in res:
        raise HTTPException(status_code=400, detail=res["error"])
    return res
