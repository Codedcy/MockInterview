from datetime import datetime
from pydantic import BaseModel, field_serializer


class ResumeResponse(BaseModel):
    id: int
    filename: str
    content_text: str
    content_structured: str
    file_size: int
    file_type: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("created_at", "updated_at")
    def serialize_dt(self, dt: datetime, _info) -> str:
        return dt.isoformat()


class ResumeListResponse(BaseModel):
    items: list[ResumeResponse]
    total: int
