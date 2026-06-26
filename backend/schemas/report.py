from datetime import datetime
from pydantic import BaseModel, field_serializer


class DimensionScore(BaseModel):
    name: str
    score: int
    comment: str


class ReportResponse(BaseModel):
    id: int
    interview_id: int
    total_score: int
    dimensions: list[DimensionScore]
    strengths: list[str]
    weaknesses: list[str]
    suggestions: list[str]
    summary: str
    created_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("created_at")
    def serialize_dt(self, dt: datetime, _info) -> str:
        return dt.isoformat()
