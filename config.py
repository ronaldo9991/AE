from __future__ import annotations

import os
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="allow", case_sensitive=False)

    HERMES_BASE_URL: str = "http://localhost:11434"
    HERMES_MODEL: str = "hermes-2-pro"

    TELEGRAM_BOT_TOKEN: Optional[str] = None
    TELEGRAM_GROUP_ID: Optional[str] = None
    TELEGRAM_OPERATOR_ID: Optional[str] = None

    DATABASE_URL: str = "sqlite+aiosqlite:///./aens.db"
    PORT: int = 8000
    LOG_LEVEL: str = "INFO"


settings = Settings()
