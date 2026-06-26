from pydantic import BaseModel


class ResumeResponse(BaseModel):
    id: int
    filename: str
    content_text: str
    content_structured: str
    file_size: int
    file_type: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class ResumeListResponse(BaseModel):
    items: list[ResumeResponse]
    total: int
