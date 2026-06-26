from datetime import datetime
from pydantic import BaseModel, field_serializer


class LibraryItemResponse(BaseModel):
    id: int
    interview_id: int | None
    category: str
    tag: str
    title: str
    content: str
    source: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @field_serializer("created_at", "updated_at")
    def serialize_dt(self, dt: datetime, _info) -> str:
        return dt.isoformat()


class LibraryListResponse(BaseModel):
    items: list[LibraryItemResponse]
    total: int


class UpdateLibraryRequest(BaseModel):
    content: str
