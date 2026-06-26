"""Report service."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.report import Report
from errors import NotFoundError


class ReportService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_report(self, report_id: int) -> Report:
        report = await self.db.get(Report, report_id)
        if not report:
            raise NotFoundError("报告", report_id)
        return report

    async def get_report_by_interview(self, interview_id: int) -> Report:
        result = await self.db.execute(
            select(Report).where(Report.interview_id == interview_id)
        )
        report = result.scalar_one_or_none()
        if not report:
            raise NotFoundError("报告", interview_id)
        return report

    async def create_report(self, data: dict) -> Report:
        report = Report(**data)
        self.db.add(report)
        await self.db.commit()
        await self.db.refresh(report)
        return report
