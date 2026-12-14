"""Application configuration.

All settings come from environment variables (or a local `.env` file in
development). Nothing secret is hard-coded: in production the host (Render,
Railway) injects the values as real environment variables.
"""

from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ folder: paths below work whatever directory the server is started from.
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",  # ignore unrelated variables (e.g. old MONGODB_* lines)
    )

    app_name: str = "Sentiment Analysis API"
    environment: str = "development"

    # --- Database ---
    # SQLite file for local development; set a PostgreSQL URL in production,
    # e.g. postgresql://user:pass@host/dbname (Neon, Supabase, Render).
    database_url: str = f"sqlite+aiosqlite:///{(BACKEND_DIR / 'sentiment.db').as_posix()}"

    # --- LLM provider ---
    # SecretStr hides the value in logs, reprs and tracebacks ("**********").
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.5-flash-lite"
    llm_timeout_seconds: float = 20.0
    llm_max_retries: int = 2

    # --- CORS ---
    # Comma-separated list, e.g. "http://localhost:5173,https://my-app.vercel.app"
    cors_origins: str = "http://localhost:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Read the environment once and reuse the same Settings object."""
    return Settings()
