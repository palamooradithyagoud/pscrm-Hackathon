"""Application settings loaded from backend/.env."""

from functools import lru_cache
from pathlib import Path
from typing import List
from urllib.parse import quote_plus

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "PSCMR Adaptive Exam Prep API"
    APP_ENV: str = "development"
    DEBUG: bool = True
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    DATABASE_URL: str = ""
    POSTGRES_HOST: str = ""
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "postgres"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = ""

    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""

    UPSTASH_VECTOR_REST_URL: str = ""
    UPSTASH_VECTOR_REST_TOKEN: str = ""
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    GEMINI_API_KEY: str = ""
    GEMINI_VISUAL_MODEL: str = "gemini-3.5-flash-lite"

    # Simple Email OTP Auth & Gmail SMTP Collaboration Invites
    AUTH_SECRET: str = "rankup-dev-auth-secret-change-in-prod"
    FRONTEND_BASE_URL: str = "http://127.0.0.1:5173"
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""

    @property
    def async_database_url(self) -> str:
        """Convert standard postgresql:// URL (or host/password fields) to postgresql+asyncpg://."""
        raw_url = self.DATABASE_URL.strip()
        if not raw_url and self.POSTGRES_HOST.strip() and self.POSTGRES_PASSWORD.strip():
            user = quote_plus(self.POSTGRES_USER.strip() or "postgres")
            password = quote_plus(self.POSTGRES_PASSWORD.strip())
            host = self.POSTGRES_HOST.strip()
            db_name = self.POSTGRES_DB.strip() or "postgres"
            return f"postgresql+asyncpg://{user}:{password}@{host}:{self.POSTGRES_PORT}/{db_name}"
        if raw_url.startswith("postgresql+asyncpg://"):
            return raw_url
        if raw_url.startswith("postgresql://"):
            return raw_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        if raw_url.startswith("postgres://"):
            return raw_url.replace("postgres://", "postgresql+asyncpg://", 1)
        return raw_url

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
