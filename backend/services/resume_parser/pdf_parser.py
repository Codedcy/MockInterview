"""Extract text from PDF files using pdfplumber."""
import io


async def parse_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF, preserving paragraph structure as Markdown."""
    import pdfplumber  # lazy import
    text = ""
    with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n\n"
    return text.strip()
