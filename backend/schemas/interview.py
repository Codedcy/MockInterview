from pydantic import BaseModel
from datetime import datetime


class CreateInterviewRequest(BaseModel):
    resume_id: int
    company: str
    level: str = ""
    position: str
    jd: str | None = None
    duration: int | None = None
    question_min: int = 7
    question_max: int = 9


class InterviewResponse(BaseModel):
    id: int
    resume_id: int
    company: str
    level: str
    position: str
    jd: str | None = None
    duration: int | None = None
    question_min: int
    question_max: int
    status: str
    total_score: int | None = None
    report_generated: bool
    created_at: datetime
    completed_at: datetime | None = None

    model_config = {"from_attributes": True}


class InterviewListResponse(BaseModel):
    items: list[InterviewResponse]
    total: int


class AnswerRequest(BaseModel):
    content: str
