"""Resume CRUD service."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.resume import Resume
from errors import NotFoundError


class ResumeService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_resumes(self) -> list[Resume]:
        result = await self.db.execute(
            select(Resume).order_by(Resume.updated_at.desc())
        )
        return list(result.scalars().all())

    async def get_resume(self, resume_id: int) -> Resume:
        resume = await self.db.get(Resume, resume_id)
        if not resume:
            raise NotFoundError("简历", resume_id)
        return resume

    async def create_resume(
        self, filename: str, content_text: str, content_structured: str,
        file_size: int, file_type: str,
    ) -> Resume:
        resume = Resume(
            filename=filename,
            content_text=content_text,
            content_structured=content_structured,
            file_size=file_size,
            file_type=file_type,
        )
        self.db.add(resume)
        await self.db.commit()
        await self.db.refresh(resume)
        return resume

    async def delete_resume(self, resume_id: int) -> None:
        resume = await self.get_resume(resume_id)
        await self.db.delete(resume)
        await self.db.commit()
