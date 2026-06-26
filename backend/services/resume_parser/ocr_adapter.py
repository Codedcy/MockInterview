"""OCR adapter — provides optional OCR extraction. No-op if unconfigured."""
from config import settings


class OCRAdapter:
    """Optional OCR adapter. If no OCR provider configured, raises NotImplementedError."""

    @property
    def is_configured(self) -> bool:
        return settings.ocr_provider is not None

    async def extract(self, file_bytes: bytes, filename: str) -> str:
        if not self.is_configured:
            raise ValueError("OCR not configured")
        raise NotImplementedError(
            f"OCR provider '{settings.ocr_provider}' not yet implemented."
        )
