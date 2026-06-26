"""Tests for service layer — CRUD operations."""
import pytest
from models.resume import Resume
from models.interview import Interview
from models.library import LibraryItem
from services.resume_service import ResumeService
from services.interview_service import InterviewService
from services.library_service import LibraryService
from errors import NotFoundError


class TestResumeService:

    @pytest.mark.asyncio
    async def test_create_and_list(self, db):
        svc = ResumeService(db)
        r = await svc.create_resume("test.pdf", "text", "text", 100, "pdf")
        assert r.id is not None
        items = await svc.list_resumes()
        assert len(items) == 1
        assert items[0].filename == "test.pdf"

    @pytest.mark.asyncio
    async def test_get_not_found(self, db):
        svc = ResumeService(db)
        with pytest.raises(NotFoundError) as exc:
            await svc.get_resume(999)
        assert exc.value.status_code == 404

    @pytest.mark.asyncio
    async def test_delete(self, db):
        svc = ResumeService(db)
        r = await svc.create_resume("f.pdf", "t", "t", 50, "pdf")
        await svc.delete_resume(r.id)
        with pytest.raises(NotFoundError):
            await svc.get_resume(r.id)


class TestInterviewService:

    @pytest.mark.asyncio
    async def test_create_interview(self, db):
        # Setup resume
        rs = ResumeService(db)
        resume = await rs.create_resume("r.pdf", "t", "t", 100, "pdf")

        svc = InterviewService(db)
        iv = await svc.create_interview({
            "resume_id": resume.id, "company": "字节", "position": "前端",
            "question_min": 5, "question_max": 8,
        })
        assert iv.id is not None
        assert iv.status == "in_progress"
        items = await svc.list_interviews()
        assert len(items) == 1

    @pytest.mark.asyncio
    async def test_update_status(self, db):
        rs = ResumeService(db)
        resume = await rs.create_resume("r.pdf", "t", "t", 100, "pdf")

        svc = InterviewService(db)
        iv = await svc.create_interview({"resume_id": resume.id, "company": "A", "position": "B"})
        updated = await svc.update_interview(iv.id, {
            "status": "completed", "total_score": 90,
        })
        assert updated.status == "completed"
        assert updated.total_score == 90


class TestLibraryService:

    @pytest.mark.asyncio
    async def test_create_and_search(self, db):
        svc = LibraryService(db)
        await svc.create_items([
            {"category": "前端基础", "tag": "JS", "title": "原型链", "content": "详细", "source": "字节面试"},
            {"category": "前端基础", "tag": "CSS", "title": "布局", "content": "Grid", "source": "阿里面试"},
            {"category": "算法", "tag": "排序", "title": "快排", "content": "分治", "source": "腾讯面试"},
        ])

        # List all
        all_items = await svc.list_items()
        assert len(all_items) == 3

        # Filter by category
        fe_items = await svc.list_items(category="前端基础")
        assert len(fe_items) == 2

        # Search
        search_items = await svc.list_items(search="原型")
        assert len(search_items) == 1
        assert search_items[0].title == "原型链"

    @pytest.mark.asyncio
    async def test_update_content(self, db):
        svc = LibraryService(db)
        await svc.create_items([
            {"category": "前端", "tag": "JS", "title": "T", "content": "old", "source": "S"},
        ])
        all_items = await svc.list_items()
        item = all_items[0]

        updated = await svc.update_item(item.id, "new content")
        assert updated.content == "new content"

    @pytest.mark.asyncio
    async def test_not_found(self, db):
        svc = LibraryService(db)
        with pytest.raises(NotFoundError):
            await svc.get_item(999)
