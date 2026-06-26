"""Interview CRUD service."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.interview import Interview
from errors import NotFoundError, ConflictError


class InterviewService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_interviews(self) -> list[Interview]:
        result = await self.db.execute(
            select(Interview).order_by(Interview.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_interview(self, interview_id: int) -> Interview:
        iv = await self.db.get(Interview, interview_id)
        if not iv:
            raise NotFoundError("面试", interview_id)
        return iv

    async def create_interview(self, data: dict) -> Interview:
        iv = Interview(**data)
        self.db.add(iv)
        await self.db.commit()
        await self.db.refresh(iv)
        return iv

    async def update_interview(self, interview_id: int, updates: dict) -> Interview:
        iv = await self.get_interview(interview_id)
        for k, v in updates.items():
            setattr(iv, k, v)
        await self.db.commit()
        await self.db.refresh(iv)
        return iv

    async def delete_interview(self, interview_id: int) -> None:
        iv = await self.get_interview(interview_id)
        await self.db.delete(iv)
        await self.db.commit()
