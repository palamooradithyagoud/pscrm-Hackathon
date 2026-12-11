from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Application settings loaded from backend/.env and environment variables."""

    mux_env_key: str = ""
    mux_token_id: str = ""
    mux_token_secret: str = ""
    mux_default_playback_id: str = "DS00Spx1CV902MCtPj5WknGlR102V5HFkDe"
    frontend_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.frontend_origins.split(",") if origin.strip()]

    @property
    def is_video_api_configured(self) -> bool:
        return bool(self.mux_token_id.strip() and self.mux_token_secret.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
