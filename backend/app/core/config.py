import os
from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    PROJECT_NAME: str = "FinMate AI"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Secret Key for JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY", "finmate-ai-super-secret-jwt-key-2026-cep-secure")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Database URL: defaults to local SQLite, easily switches to PostgreSQL
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./finmate.db")
    
    # Banking Simulator URL and Webhook Secret
    BANKING_SIMULATOR_URL: str = os.getenv("BANKING_SIMULATOR_URL", "http://localhost:8001")
    WEBHOOK_SECRET: str = os.getenv("WEBHOOK_SECRET", "finmate_sim_secret_key_8899")
    
    # Optional LLM Key (Google Gemini API / OpenAI)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    
    # CORS Origins
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://localhost:8000",
        "http://localhost:8001",
        "*"
    ]

    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
