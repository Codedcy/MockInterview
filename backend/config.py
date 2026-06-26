"""Application configuration loaded from environment variables / .env file."""
from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    # DeepSeek
    deepseek_api_key: str
    deepseek_base_url: str = "https://api.deepseek.com"
    deepseek_model: str = "deepseek-v4-pro"

    # Database
    db_path: str = str(Path(__file__).parent / "data" / "mockinterview.db")

    # OCR (optional)
    ocr_provider: str | None = None   # "aliyun" | "baidu" | "paddleocr"
    ocr_api_key: str | None = None
    ocr_api_secret: str | None = None

    # Logging
    log_level: str = "INFO"


settings = Settings()
