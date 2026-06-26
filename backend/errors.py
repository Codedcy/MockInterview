"""Application errors with user-facing Chinese messages."""
import logging
from fastapi import Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("mockinterview")


class AppError(Exception):
    def __init__(self, code: str, user_message: str, status_code: int = 400, detail: str | None = None):
        self.code = code
        self.user_message = user_message
        self.status_code = status_code
        self.detail = detail


class NotFoundError(AppError):
    def __init__(self, entity: str, identifier: int):
        super().__init__(
            code=f"NOT_FOUND_{entity.upper()}",
            user_message=f"找不到该{entity}记录，可能已被删除",
            status_code=404,
            detail=f"{entity} id={identifier}",
        )


class ConflictError(AppError):
    def __init__(self, code: str, user_message: str, detail: str | None = None):
        super().__init__(code=code, user_message=user_message, status_code=409, detail=detail)


class ParseError(AppError):
    def __init__(self, code: str, user_message: str, detail: str | None = None):
        super().__init__(code=code, user_message=user_message, status_code=400, detail=detail)


async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "code": exc.code,
            "userMessage": exc.user_message,
            "detail": exc.detail,
        },
    )


async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error")
    return JSONResponse(
        status_code=500,
        content={
            "code": "SERVER_INTERNAL",
            "userMessage": "服务出错了，请稍后重试。如问题持续，请重启服务",
            "detail": str(exc),
        },
    )
