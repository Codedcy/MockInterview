"""Extract text from DOCX files using python-docx."""
import io


async def parse_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX, converting headings and lists to Markdown."""
    from docx import Document  # lazy import
    doc = Document(io.BytesIO(file_bytes))
    lines = []
    for para in doc.paragraphs:
        text = para.text.strip()
        if not text:
            lines.append("")
            continue
        style = para.style.name.lower() if para.style and para.style.name else ""
        if "heading" in style or "title" in style:
            level = 1
            for c in style:
                if c.isdigit():
                    level = int(c)
                    break
            lines.append("#" * level + " " + text)
        elif "list" in style:
            lines.append("- " + text)
        else:
            lines.append(text)
    return "\n\n".join(lines)
