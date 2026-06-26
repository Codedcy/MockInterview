"""Tests for SQLAlchemy models — verify table creation and field defaults."""
import pytest
from models.resume import Resume
from models.interview import Interview
from models.question import Question
from models.message import Message
from models.report import Report
from models.library import LibraryItem


@pytest.mark.asyncio
async def test_resume_creation(db):
    resume = Resume(filename="test.pdf", content_text="hello", content_structured="# hello",
                    file_size=1024, file_type="pdf")
    db.add(resume)
    await db.commit()
    await db.refresh(resume)
    assert resume.id is not None
    assert resume.filename == "test.pdf"
    assert resume.created_at is not None


@pytest.mark.asyncio
async def test_interview_creation(db):
    # Need resume first (FK)
    resume = Resume(filename="r.pdf", content_text="text", content_structured="text",
                    file_size=100, file_type="pdf")
    db.add(resume)
    await db.commit()

    iv = Interview(resume_id=resume.id, company="字节跳动", level="P7",
                   position="前端工程师", question_min=7, question_max=9)
    db.add(iv)
    await db.commit()
    await db.refresh(iv)
    assert iv.id is not None
    assert iv.status == "in_progress"
    assert iv.report_generated is False
    assert iv.total_score is None


@pytest.mark.asyncio
async def test_question_lifecycle(db):
    resume = Resume(filename="r.pdf", content_text="t", content_structured="t",
                    file_size=100, file_type="pdf")
    db.add(resume)
    await db.commit()
    iv = Interview(resume_id=resume.id, company="A", position="B")
    db.add(iv)
    await db.commit()

    q = Question(interview_id=iv.id, order=1, text="请自我介绍", status="current")
    db.add(q)
    await db.commit()
    await db.refresh(q)
    assert q.status == "current"

    q.status = "done"
    q.evaluation_json = '{"decision":"passed","score":8}'
    await db.commit()
    await db.refresh(q)
    assert q.status == "done"
    assert q.evaluation_json is not None
    assert "passed" in q.evaluation_json


@pytest.mark.asyncio
async def test_message_roles(db):
    resume = Resume(filename="r.pdf", content_text="t", content_structured="t",
                    file_size=100, file_type="pdf")
    db.add(resume)
    await db.commit()
    iv = Interview(resume_id=resume.id, company="A", position="B")
    db.add(iv)
    await db.commit()

    msg_agent = Message(interview_id=iv.id, role="agent", content="你好")
    msg_user = Message(interview_id=iv.id, role="user", content="回答")
    db.add_all([msg_agent, msg_user])
    await db.commit()

    assert msg_agent.role == "agent"
    assert msg_user.role == "user"


@pytest.mark.asyncio
async def test_report_json_fields(db):
    resume = Resume(filename="r.pdf", content_text="t", content_structured="t",
                    file_size=100, file_type="pdf")
    db.add(resume)
    await db.commit()
    iv = Interview(resume_id=resume.id, company="A", position="B")
    db.add(iv)
    await db.commit()

    report = Report(
        interview_id=iv.id, total_score=85,
        dimensions_json='[{"name":"技术深度","score":88}]',
        strengths_json='["优势1"]',
        weaknesses_json='["不足1"]',
        suggestions_json='["建议1"]',
        summary="整体不错",
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)
    assert report.total_score == 85
    assert "技术深度" in report.dimensions_json


@pytest.mark.asyncio
async def test_library_item(db):
    item = LibraryItem(
        category="前端基础", tag="React", title="Fiber架构",
        content="详细内容...", source="字节跳动面试",
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    assert item.id is not None
    assert item.category == "前端基础"
    assert item.created_at is not None
    assert item.updated_at is not None
