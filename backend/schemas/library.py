from pydantic import BaseModel


class LibraryItemResponse(BaseModel):
    id: int
    interview_id: int | None
    category: str
    tag: str
    title: str
    content: str
    source: str
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}


class LibraryListResponse(BaseModel):
    items: list[LibraryItemResponse]
    total: int


class UpdateLibraryRequest(BaseModel):
    content: str
