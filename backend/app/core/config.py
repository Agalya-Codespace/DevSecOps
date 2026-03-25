from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "AI-DevSecOps Platform"
    APP_VERSION: str = "1.0.0"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://devsecops:devsecops@db:5432/devsecops"
    DATABASE_ECHO: bool = False

    # Redis
    REDIS_URL: str = "redis://redis:6379/0"

    # Security / JWT
    SECRET_KEY: str = "change-me-in-production-use-256-bit-random-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    ALLOWED_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]

    # Anthropic (LLM Triage)
    ANTHROPIC_API_KEY: str = ""

    # ML Model paths
    THREAT_MODEL_PATH: str = "/app/ml/models/threat_model.joblib"
    RISK_THRESHOLD_HIGH: int = 20
    RISK_THRESHOLD_MEDIUM: int = 10

    # Celery
    CELERY_BROKER_URL: str = "redis://redis:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://redis:6379/2"

    # Prometheus
    METRICS_ENABLED: bool = True


settings = Settings()
