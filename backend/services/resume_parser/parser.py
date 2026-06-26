"""Unified resume parser entry point."""
from dataclasses import dataclass
from .pdf_parser import parse_pdf
from .docx_parser import parse_docx
from .ocr_adapter import OCRAdapter
from .structurizer import structurize_resume


@dataclass
class ParsedResume:
    content_text: str       # raw extracted Markdown
    content_structured: str  # LLM-reorganized Markdown
    warning: str | None     # non-blocking warning (e.g. scanned PDF without OCR)


class ResumeParser:
    def __init__(self, ocr: OCRAdapter):
        self.ocr = ocr

    async def parse(self, file_bytes: bytes, filename: str) -> ParsedResume:
        ext = filename.rsplit(".", 1)[-1].lower()
        if ext == "pdf":
            text = await parse_pdf(file_bytes)
        elif ext == "docx":
            text = await parse_docx(file_bytes)
        else:
            raise ValueError(f"Unsupported file type: {ext}")

        warning = None
        if len(text.strip()) < 100 and self.ocr.is_configured:
            try:
                text = await self.ocr.extract(file_bytes, filename)
            except Exception:
                pass

        if len(text.strip()) < 100 and not self.ocr.is_configured:
            warning = "该 PDF 可能为扫描件，识别效果可能不佳。建议在设置中配置 OCR 识别服务以提升效果"

        return ParsedResume(
            content_text=text,
            content_structured="",  # filled later by caller with LLM
            warning=warning,
        )
