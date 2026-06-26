"""Resume API routes."""
from fastapi import APIRouter, UploadFile, File, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.resume_service import ResumeService
from services.resume_parser.parser import ResumeParser
from services.resume_parser.ocr_adapter import OCRAdapter
from services.resume_parser.structurizer import structurize_resume
from schemas.resume import ResumeResponse, ResumeListResponse
from errors import ParseError

router = APIRouter(prefix="/api/v1/resumes")

ALLOWED_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}
MAX_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("", response_model=ResumeResponse)
async def upload_resume(file: UploadFile = File(...), db: AsyncSession = Depends(get_db)):
    if file.content_type not in ALLOWED_TYPES:
        raise ParseError(
            code="PARSE_ERROR_UNSUPPORTED_FORMAT",
            user_message="该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历",
            detail=f"content_type: {file.content_type}",
        )
    content = await file.read()
    if len(content) > MAX_SIZE:
        raise ParseError(
            code="PARSE_ERROR_FILE_TOO_LARGE",
            user_message="文件大小超过 10MB 限制，请压缩后重新上传",
        )

    file_type = ALLOWED_TYPES[file.content_type]
    ocr = OCRAdapter()
    parser = ResumeParser(ocr)
    try:
        parsed = await parser.parse(content, file.filename)
    except (ValueError, Exception) as e:
        raise ParseError(
            code="PARSE_ERROR_CORRUPTED_FILE",
            user_message="文件似乎已损坏或格式不正确，无法正常解析",
            detail=str(e),
        )

    # LLM structurize (best-effort)
    structured = parsed.content_text
    try:
        from agent.llm_client import get_llm_client  # lazy import
        llm = get_llm_client()
        structured = await structurize_resume(llm, parsed.content_text)
    except Exception:
        pass  # fallback: use raw text

    service = ResumeService(db)
    resume = await service.create_resume(
        filename=file.filename or "未命名简历",
        content_text=parsed.content_text,
        content_structured=structured,
        file_size=len(content),
        file_type=file_type,
    )
    return resume


@router.get("", response_model=ResumeListResponse)
async def list_resumes(db: AsyncSession = Depends(get_db)):
    service = ResumeService(db)
    resumes = await service.list_resumes()
    return ResumeListResponse(items=resumes, total=len(resumes))


@router.get("/{resume_id}", response_model=ResumeResponse)
async def get_resume(resume_id: int, db: AsyncSession = Depends(get_db)):
    service = ResumeService(db)
    return await service.get_resume(resume_id)


@router.delete("/{resume_id}")
async def delete_resume(resume_id: int, db: AsyncSession = Depends(get_db)):
    service = ResumeService(db)
    await service.delete_resume(resume_id)
    return {"ok": True}
