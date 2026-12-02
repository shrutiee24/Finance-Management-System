import os
from pydantic_settings import BaseSettings

class SimSettings(BaseSettings):
    PROJECT_NAME: str = "FinMate Simulated Banking Service"
    VERSION: str = "1.0.0"
    PORT: int = 8001
    DATABASE_URL: str = os.getenv("SIM_DATABASE_URL", "sqlite:///./sim_bank.db")
    FINMATE_WEBHOOK_URL: str = os.getenv("FINMATE_WEBHOOK_URL", "http://localhost:8000/api/v1/sync/webhook")
    WEBHOOK_SECRET: str = os.getenv("WEBHOOK_SECRET", "finmate_sim_secret_key_8899")

sim_settings = SimSettings()
