from pydantic import BaseModel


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
    created_at: str

    model_config = {"from_attributes": True}
