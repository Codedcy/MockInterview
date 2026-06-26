"""Interview API routes — CRUD + SSE streaming endpoints."""
import json
import asyncio
from fastapi import APIRouter, Depends, BackgroundTasks
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db, async_session
from services.interview_service import InterviewService
from services.resume_service import ResumeService
from schemas.interview import CreateInterviewRequest, InterviewResponse, InterviewListResponse, AnswerRequest
from errors import ConflictError
from agent.llm_client import get_llm_client
import agent.mcp_client as mcp_mod
from agent.engine import InterviewAgent, _agent_registry

router = APIRouter(prefix="/api/v1/interviews")


@router.post("", response_model=InterviewResponse)
async def create_interview(body: CreateInterviewRequest, db: AsyncSession = Depends(get_db)):
    await ResumeService(db).get_resume(body.resume_id)
    service = InterviewService(db)
    return await service.create_interview(body.model_dump())


@router.get("", response_model=InterviewListResponse)
async def list_interviews(db: AsyncSession = Depends(get_db)):
    service = InterviewService(db)
    interviews = await service.list_interviews()
    return InterviewListResponse(items=interviews, total=len(interviews))


@router.get("/{interview_id}", response_model=InterviewResponse)
async def get_interview(interview_id: int, db: AsyncSession = Depends(get_db)):
    service = InterviewService(db)
    return await service.get_interview(interview_id)


@router.delete("/{interview_id}")
async def delete_interview(interview_id: int, db: AsyncSession = Depends(get_db)):
    service = InterviewService(db)
    await service.delete_interview(interview_id)
    return {"ok": True}


# ── SSE helper ──────────────────────────────────────────────────

async def _sse_generator(queue: asyncio.Queue):
    while True:
        event = await queue.get()
        if event["type"] == "__done__":
            break
        yield f"event: {event['type']}\n"
        yield f"data: {json.dumps(event['data'], ensure_ascii=False)}\n\n"


# ── SSE streaming endpoints ─────────────────────────────────────

@router.post("/{interview_id}/start")
async def start_interview(interview_id: int, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)):
    """Start the interview agent. Returns immediately; stream via GET /stream."""
    svc = InterviewService(db)
    await svc.get_interview(interview_id)

    stream_queue: asyncio.Queue = asyncio.Queue()

    agent = InterviewAgent(
        llm=get_llm_client(),
        mcp=mcp_mod._mcp_manager,
        db_factory=async_session,
    )
    agent._stream_queue = stream_queue
    agent._answer_queue = asyncio.Queue()
    agent._end_signal = asyncio.Event()
    _agent_registry[interview_id] = agent

    background_tasks.add_task(agent.run, interview_id, stream_queue)
    return {"ok": True}


@router.get("/{interview_id}/stream")
async def interview_stream(interview_id: int):
    """SSE stream for an active interview."""
    agent = _agent_registry.get(interview_id)
    if not agent or not agent._stream_queue:
        raise ConflictError("INTERVIEW_NO_QUESTIONS", "面试还没开始，请先点击「开始面试」")
    return StreamingResponse(
        _sse_generator(agent._stream_queue),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/{interview_id}/answer")
async def submit_answer(interview_id: int, body: AnswerRequest):
    agent = _agent_registry.get(interview_id)
    if not agent:
        raise ConflictError("INTERVIEW_NO_QUESTIONS", "面试还没开始，请先点击「开始面试」")
    await agent.submit_answer(body.content)
    return {"ok": True}


@router.post("/{interview_id}/end")
async def end_interview(interview_id: int):
    agent = _agent_registry.get(interview_id)
    if not agent:
        raise ConflictError("INTERVIEW_NO_QUESTIONS", "面试还没开始，请先点击「开始面试」")
    await agent.end_interview()
    return {"ok": True}
