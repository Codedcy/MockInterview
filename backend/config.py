"""Application configuration — reads from environment variables (no .env required)."""
from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    model_config = {
        "env_file": str(Path(__file__).parent / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }

    # DeepSeek — set DEEPSEEK_API_KEY in your system environment
    deepseek_api_key: str = ""
    deepseek_base_url: str = "https://api.deepseek.com"
    deepseek_model: str = "deepseek-v4-pro"

    # Database
    db_path: str = str(Path(__file__).parent / "data" / "mockinterview.db")

    # OCR (optional)
    ocr_provider: str | None = None
    ocr_api_key: str | None = None
    ocr_api_secret: str | None = None

    # Logging
    log_level: str = "INFO"


settings = Settings()

if not settings.deepseek_api_key:
    raise RuntimeError(
        "DEEPSEEK_API_KEY 未设置。请在系统环境变量中设置：\n"
        "  Windows: setx DEEPSEEK_API_KEY sk-xxx\n"
        "  macOS/Linux: export DEEPSEEK_API_KEY=sk-xxx\n"
        "或者在 backend/.env 文件中写入：DEEPSEEK_API_KEY=sk-xxx"
    )
