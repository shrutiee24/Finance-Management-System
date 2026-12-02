from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import Dict, Any, List
from backend.app.core.database import get_db
from backend.app.core.deps import get_current_user
from backend.app.models.models import User
from backend.app.schemas.schemas import (
    AICategorizeRequest, AICategorizeResponse, SpendForecastResponse,
    SpendTrendItem, WhatIfRequest, WhatIfResponse, AnomalyItem
)
from backend.app.services.categorization_service import categorizer
from backend.app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/ai", tags=["AI & Machine Learning"])

@router.post("/categorize", response_model=AICategorizeResponse)
def categorize_text(req: AICategorizeRequest):
    cat, conf, src = categorizer.categorize(req.description)
    return {
        "description": req.description,
        "category": cat,
        "confidence_score": conf,
        "source": src
    }

@router.get("/model-metrics")
def get_model_evaluation_metrics():
    return categorizer.get_metrics()

@router.get("/forecast", response_model=SpendForecastResponse)
def get_spend_forecast(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AnalyticsService.get_spending_forecast(db, current_user.id)

@router.get("/trends", response_model=List[SpendTrendItem])
def get_spend_trends(
    months: int = Query(6, ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_spending_trends(db, current_user.id, months_back=months)

@router.get("/budget-recommendations")
def get_budget_recommendations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AnalyticsService.get_smart_budget_recommendations(db, current_user.id)

@router.post("/what-if", response_model=WhatIfResponse)
def simulate_what_if_purchase(
    req: WhatIfRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return AnalyticsService.what_if_analysis(
        db, current_user.id, req.item_name, req.amount, req.category
    )

@router.get("/anomalies", response_model=List[AnomalyItem])
def get_spending_anomalies(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AnalyticsService.detect_anomalies(db, current_user.id)
