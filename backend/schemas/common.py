from pydantic import BaseModel


class ErrorResponse(BaseModel):
    code: str
    userMessage: str
    detail: str | None = None
