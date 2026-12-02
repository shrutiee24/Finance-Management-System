import pytest
from decimal import Decimal
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.app.core.database import Base, get_db
from backend.app.main import app
from backend.app.services.categorization_service import categorizer
from backend.app.services.csv_service import CSVService

# Test database file
import os
TEST_DB_PATH = "./test_finmate.db"
if os.path.exists(TEST_DB_PATH):
    try:
        os.remove(TEST_DB_PATH)
    except Exception:
        pass

SQLALCHEMY_DATABASE_URL = f"sqlite:///{TEST_DB_PATH}"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Ensure models are imported and tables created
import backend.app.models.models
Base.metadata.create_all(bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(scope="module")
def setup_user():
    # Register test user 1
    resp = client.post("/api/v1/auth/register", json={
        "email": "testuser@finmate.ai",
        "full_name": "Test User",
        "password": "Password123!"
    })
    data = resp.json()
    token = data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Register user 2 for cross-user security testing
    resp2 = client.post("/api/v1/auth/register", json={
        "email": "attacker@finmate.ai",
        "full_name": "Attacker User",
        "password": "Password123!"
    })
    token2 = resp2.json()["access_token"]
    headers2 = {"Authorization": f"Bearer {token2}"}

    return {"headers": headers, "headers2": headers2}

def test_user_registration_and_login(setup_user):
    # Login with valid credentials
    resp = client.post("/api/v1/auth/login", json={
        "email": "testuser@finmate.ai",
        "password": "Password123!"
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()

    # Login with invalid password
    resp_invalid = client.post("/api/v1/auth/login", json={
        "email": "testuser@finmate.ai",
        "password": "WrongPassword"
    })
    assert resp_invalid.status_code == 401

def test_account_creation_and_ownership(setup_user):
    headers = setup_user["headers"]
    headers2 = setup_user["headers2"]

    # Create account for user 1
    resp = client.post("/api/v1/accounts", json={
        "account_name": "Primary HDFC Savings",
        "bank_name": "HDFC Bank",
        "account_number_masked": "•••• 1234",
        "account_type": "Savings",
        "balance": 25000.00,
        "bank_account_id": "SIM-HDFC-202"
    }, headers=headers)
    assert resp.status_code == 200
    account_id = resp.json()["id"]

    # Verify user 1 can see account
    resp_list = client.get("/api/v1/accounts", headers=headers)
    assert any(a["id"] == account_id for a in resp_list.json())

    # Verify cross-user isolation: user 2 CANNOT access user 1's account
    resp_cross = client.get(f"/api/v1/accounts/{account_id}", headers=headers2)
    assert resp_cross.status_code == 404

def test_transaction_creation_and_ai_categorization(setup_user):
    headers = setup_user["headers"]

    # Get user 1's account
    accs = client.get("/api/v1/accounts", headers=headers).json()
    acc_id = accs[0]["id"]
    initial_balance = accs[0]["balance"]

    # Create transaction without explicit category -> triggers AI categorizer
    resp = client.post("/api/v1/transactions", json={
        "account_id": acc_id,
        "description": "UPI-SWIGGY-BANGALORE",
        "amount": 450.00,
        "type": "debit"
    }, headers=headers)
    assert resp.status_code == 200
    tx = resp.json()
    assert tx["category"] == "Food & Dining"
    assert tx["is_categorized_by_ai"] is True

    # Verify account balance was deducted
    acc_updated = client.get(f"/api/v1/accounts/{acc_id}", headers=headers).json()
    expected_balance = float(Decimal(str(initial_balance)) - Decimal("450.00"))
    assert float(acc_updated["balance"]) == expected_balance

def test_webhook_synchronization_and_duplicate_prevention(setup_user):
    # Send simulated transaction via webhook
    webhook_payload = {
        "event": "transaction.created",
        "secret": "finmate_sim_secret_key_8899",
        "transaction": {
            "bank_account_id": "SIM-HDFC-202",
            "bank_transaction_id": "SIM-TXN-9999",
            "reference_number": "UPI/SIM/9999",
            "timestamp": "2026-10-22T10:00:00Z",
            "description": "UBER TRIP WHITEFIELD",
            "amount": 350.00,
            "type": "debit"
        }
    }
    resp = client.post("/api/v1/sync/webhook", json=webhook_payload)
    assert resp.status_code == 200
    assert resp.json()["status"] == "imported"
    assert resp.json()["category"] == "Transportation"

    # Send the EXACT SAME transaction again -> verify duplicate is skipped (idempotent!)
    resp_dup = client.post("/api/v1/sync/webhook", json=webhook_payload)
    assert resp_dup.status_code == 200
    assert resp_dup.json()["status"] == "duplicate_skipped"

def test_budget_creation_and_calculation(setup_user):
    headers = setup_user["headers"]

    resp = client.post("/api/v1/budgets", json={
        "category": "Food & Dining",
        "monthly_limit": 5000.00,
        "alert_threshold": 0.80
    }, headers=headers)
    assert resp.status_code == 200
    budget = resp.json()
    assert float(budget["monthly_limit"]) == 5000.00
    assert float(budget["spent_amount"]) >= 450.00
    assert budget["status"] in ["normal", "warning"]

def test_savings_goals_and_deposits(setup_user):
    headers = setup_user["headers"]

    # Create savings goal
    resp = client.post("/api/v1/savings", json={
        "title": "Emergency Fund",
        "target_amount": 20000.00,
        "current_amount": 5000.00,
        "target_date": "2027-01-01"
    }, headers=headers)
    assert resp.status_code == 200
    goal = resp.json()
    assert goal["progress_percentage"] == 25.0

    # Deposit into goal
    goal_id = goal["id"]
    resp_deposit = client.post(f"/api/v1/savings/{goal_id}/deposit", json={
        "amount": 2500.00
    }, headers=headers)
    assert resp_deposit.status_code == 200
    assert float(resp_deposit.json()["current_amount"]) == 7500.00
    assert resp_deposit.json()["progress_percentage"] == 37.5

def test_ai_chatbot_financial_tools(setup_user):
    headers = setup_user["headers"]

    # Ask chatbot for monthly spending
    resp = client.post("/api/v1/chat/message", json={
        "message": "How much money did I spend this month?"
    }, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "₹" in data["reply"]
    assert len(data["executed_tools"]) > 0

def test_csv_import_workflow(setup_user):
    headers = setup_user["headers"]
    accs = client.get("/api/v1/accounts", headers=headers).json()
    acc_id = accs[0]["id"]

    sample_csv = CSVService.get_sample_csv()

    # Preview CSV
    files = {"file": ("statement.csv", sample_csv.encode("utf-8"), "text/csv")}
    resp_preview = client.post("/api/v1/csv/preview", data={"account_id": acc_id}, files=files, headers=headers)
    assert resp_preview.status_code == 200
    preview = resp_preview.json()
    assert preview["total_detected_rows"] > 5
    assert len(preview["rows"]) > 5

    # Confirm Import
    resp_confirm = client.post("/api/v1/csv/confirm", json={
        "account_id": acc_id,
        "filename": "statement.csv",
        "approved_rows": preview["rows"]
    }, headers=headers)
    assert resp_confirm.status_code == 200
    assert resp_confirm.json()["imported_count"] > 0
