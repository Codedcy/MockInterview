"""Report API routes."""
import json
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.report_service import ReportService
from schemas.report import ReportResponse

router = APIRouter(prefix="/api/v1")


@router.get("/reports/{report_id}", response_model=ReportResponse)
async def get_report(report_id: int, db: AsyncSession = Depends(get_db)):
    svc = ReportService(db)
    report = await svc.get_report(report_id)
    return _to_response(report)


@router.get("/interviews/{interview_id}/report", response_model=ReportResponse)
async def get_interview_report(interview_id: int, db: AsyncSession = Depends(get_db)):
    svc = ReportService(db)
    report = await svc.get_report_by_interview(interview_id)
    return _to_response(report)


def _to_response(report) -> ReportResponse:
    return ReportResponse(
        id=report.id,
        interview_id=report.interview_id,
        total_score=report.total_score,
        dimensions=json.loads(report.dimensions_json),
        strengths=json.loads(report.strengths_json),
        weaknesses=json.loads(report.weaknesses_json),
        suggestions=json.loads(report.suggestions_json),
        summary=report.summary,
        created_at=str(report.created_at),
    )
