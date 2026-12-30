"""Settings, read from environment variables (see .env.example)."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: Literal["local", "testing", "production"] = "local"
    # Shared secret Laravel sends as "Authorization: Bearer ...". Required in production.
    ai_service_token: str = ""
    data_dir: Path = Path("storage")

    # "none" keeps everything local: NLP and trained models only, no text leaves the server.
    llm_provider: Literal["none", "anthropic", "openai", "ollama"] = "none"
    llm_model: str = ""
    llm_api_key: str = ""
    llm_base_url: str = ""
    llm_timeout_seconds: int = 60
    llm_max_tokens: int = 16000
    # Anthropic only: how much the model thinks before answering.
    llm_effort: Literal["low", "medium", "high"] = "medium"

    # Predictions below this confidence go to the LLM (if configured) and to a person.
    review_threshold: float = 0.7
    max_batch: int = 100
    max_consultation_comments: int = 1000


@lru_cache
def get_settings() -> Settings:
    return Settings()
