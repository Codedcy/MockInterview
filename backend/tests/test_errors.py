"""Tests for error handling module."""
import pytest
from errors import AppError, NotFoundError, ConflictError, ParseError


def test_app_error_minimal():
    err = AppError("TEST_CODE", "测试错误")
    assert err.code == "TEST_CODE"
    assert err.user_message == "测试错误"
    assert err.status_code == 400
    assert err.detail is None


def test_app_error_full():
    err = AppError("TEST", "msg", status_code=422, detail="extra")
    assert err.status_code == 422
    assert err.detail == "extra"


def test_not_found_error():
    err = NotFoundError("简历", 42)
    assert err.code == "NOT_FOUND_简历"
    assert err.status_code == 404
    assert "简历" in err.user_message
    assert "42" in err.detail or "42" in str(err.detail)


def test_conflict_error():
    err = ConflictError("CONFLICT_CODE", "冲突了", detail="reason")
    assert err.status_code == 409
    assert err.code == "CONFLICT_CODE"


def test_parse_error():
    err = ParseError("PARSE_X", "解析失败", detail="bad format")
    assert err.status_code == 400


def test_error_response_structure():
    """Verify error objects carry the three fields: code, userMessage, detail."""
    err = AppError("TEST_CODE", "用户可见的消息", detail="调试信息")
    # These are the three fields the frontend expects
    assert err.code == "TEST_CODE"
    assert err.user_message == "用户可见的消息"
    assert err.detail == "调试信息"
