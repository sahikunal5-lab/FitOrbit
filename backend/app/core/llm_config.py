from functools import lru_cache

from pydantic import SecretStr

from pydantic_settings import (
    BaseSettings,
    SettingsConfigDict,
)


# ==========================================
# LLM CONFIGURATION
# ==========================================

class LLMSettings(BaseSettings):

    groq_api_key: SecretStr

    groq_base_url: str = (
        "https://api.groq.com/openai/v1"
    )

    groq_model: str = "openai/gpt-oss-20b"
    
    groq_vision_model: str = "qwen/qwen3.8-27b"
    
    model_config = SettingsConfigDict(
        env_file=".env",
        extra="ignore",
    )


# ==========================================
# CACHED LLM SETTINGS
# ==========================================

@lru_cache
def get_llm_settings() -> LLMSettings:

    return LLMSettings()  # pyright: ignore[reportCallIssue]