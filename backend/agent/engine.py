"""Interview Agent — 4-phase orchestration engine."""
import json
import asyncio
import logging
from datetime import datetime as dt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from .llm_client import LLMClient
from .mcp_client import MCPClientManager
from .prompts import (
    PROMPT_PREPARE, PROMPT_GENERATE_QUESTION, PROMPT_EVALUATE,
    PROMPT_REPORT, PROMPT_EXTRACT_LIBRARY,
)

logger = logging.getLogger("mockinterview.agent")


class InterviewAgent:
    MAX_FOLLOW_UPS = 2

    def __init__(self, llm: LLMClient, mcp: MCPClientManager, db_factory):
        self.llm = llm
        self.mcp = mcp
        self.db_factory = db_factory
        self._stream_queue: asyncio.Queue | None = None
        self._answer_queue: asyncio.Queue | None = None
        self._end_signal: asyncio.Event | None = None

    # ── Public API ──────────────────────────────────────────────

    async def run(self, interview_id: int, stream_queue: asyncio.Queue):
        self._stream_queue = stream_queue
        self._answer_queue = asyncio.Queue()
        self._end_signal = asyncio.Event()

        async with self.db_factory() as db:
            try:
                ctx = await self._prepare(interview_id, db)
                await self._execute(interview_id, ctx, db)
                report = await self._report(interview_id, ctx, db)
                await self._extract_library(interview_id, ctx, report, db)
            except Exception as e:
                logger.exception("Agent pipeline error")
                await self._emit("agent_error", {
                    "code": "AGENT_ERROR",
                    "userMessage": f"面试过程中出现异常，面试进度已保存: {e}",
                })
            finally:
                await self._emit("__done__", {})

    async def submit_answer(self, content: str):
        if self._answer_queue is not None:
            await self._answer_queue.put(content)

    async def end_interview(self):
        if self._end_signal is not None:
            self._end_signal.set()

    # ── SSE helper ──────────────────────────────────────────────

    async def _emit(self, event_type: str, data: dict):
        if self._stream_queue is not None:
            await self._stream_queue.put({"type": event_type, "data": data})

    # ── Phase 1: PREPARE ────────────────────────────────────────

    async def _prepare(self, interview_id: int, db: AsyncSession) -> dict:
        from models.interview import Interview as IVModel
        from models.resume import Resume

        iv = await db.get(IVModel, interview_id)
        resume = await db.get(Resume, iv.resume_id)
        resume_text = resume.content_structured or resume.content_text

        # Web search
        company_query = f"{iv.company} {iv.position} 面试经验 面经"
        tech_query = f"{iv.position} 面试 高频考点 技术栈 {iv.company}"
        search_text = ""
        tools = self.mcp.get_tools()
        if tools:
            try:
                messages = [
                    {"role": "system", "content": "Use web_search and web_fetch tools to research interview intelligence. Search for relevant interview experiences and tech trends, then fetch the most valuable 2-3 pages."},
                    {"role": "user", "content": f"Search: 1) {company_query} 2) {tech_query}. Then fetch the top 2-3 relevant results."},
                ]
                resp = await self.llm.chat_with_tools(messages, tools)
                for _ in range(3):
                    if "tool_calls" not in resp:
                        break
                    messages.append(resp)
                    for tc in resp["tool_calls"]:
                        args = json.loads(tc["function"]["arguments"])
                        result = await self.mcp.call_tool(tc["function"]["name"], args)
                        messages.append({"role": "tool", "tool_call_id": tc["id"], "content": result})
                    resp = await self.llm.chat_with_tools(messages, tools)
                search_text = resp.get("content", "")
            except Exception as e:
                logger.warning(f"WebSearch failed: {e}")

        # LLM strategy
        strategy_text = await self.llm.chat(
            system_prompt="输出合法JSON，不要包含代码块标记。",
            user_message=PROMPT_PREPARE.format(
                resume=resume_text,
                company=iv.company, level=iv.level, position=iv.position,
                jd=iv.jd or "未提供",
                question_min=iv.question_min, question_max=iv.question_max,
                search_results=search_text or "无搜索结果",
            ),
            reasoning_effort="high",
        )
        strategy = json.loads(strategy_text)

        await self._emit("start", {
            "total_questions": strategy["total_questions"],
            "dimensions": strategy["dimensions"],
        })

        return {"strategy": strategy, "resume": resume, "interview": iv}

    # ── Phase 2: EXECUTE ────────────────────────────────────────

    async def _execute(self, interview_id: int, ctx: dict, db: AsyncSession):
        from models.question import Question
        from models.message import Message

        strategy = ctx["strategy"]
        iv = ctx["interview"]
        questions_outline = strategy["questions"]

        for q_data in questions_outline:
            if self._end_signal and self._end_signal.is_set():
                return

            # Stream question generation
            system_prompt = PROMPT_GENERATE_QUESTION.format(
                company=iv.company, position=iv.position, level=iv.level,
                outline=q_data["outline"],
            )
            full_text = ""
            async for token in self.llm.chat_stream([
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": "生成问题"},
            ]):
                full_text += token
                await self._emit("token", {"text": token})

            question = Question(
                interview_id=interview_id, order=q_data["order"],
                text=full_text, status="current",
            )
            db.add(question)
            await db.commit()
            await db.refresh(question)

            # Save agent message
            db.add(Message(interview_id=interview_id, question_id=question.id, role="agent", content=full_text))
            await db.commit()

            await self._emit("question", {
                "id": question.id, "order": q_data["order"],
                "text": full_text, "status": "current",
            })

            # Follow-up loop
            follow_up_count = 0
            current_q_text = full_text
            while follow_up_count <= self.MAX_FOLLOW_UPS:
                if self._end_signal and self._end_signal.is_set():
                    return

                answer = await self._wait_for_answer()
                if not answer:
                    break

                db.add(Message(interview_id=interview_id, question_id=question.id, role="user", content=answer))
                await db.commit()

                eval_text = await self.llm.chat(
                    system_prompt="输出合法JSON，不要包含代码块标记。",
                    user_message=PROMPT_EVALUATE.format(question=current_q_text, answer=answer),
                )
                evaluation = json.loads(eval_text)
                question.evaluation_json = json.dumps(evaluation, ensure_ascii=False)
                await db.commit()

                await self._emit("evaluation", {"question_id": question.id, "result": evaluation["decision"]})

                if evaluation["decision"] == "passed":
                    question.status = "done"
                    await db.commit()
                    break
                elif evaluation["decision"] == "follow_up" and follow_up_count < self.MAX_FOLLOW_UPS:
                    follow_up_count += 1
                    fu_text = evaluation.get("follow_up_question", "请进一步说明")
                    await self._emit("follow_up", {"text": fu_text, "round": follow_up_count})
                    db.add(Message(interview_id=interview_id, question_id=question.id, role="agent", content=fu_text))
                    await db.commit()
                    current_q_text = fu_text
                elif evaluation["decision"] == "hint" and follow_up_count < self.MAX_FOLLOW_UPS:
                    follow_up_count += 1
                    hint_text = evaluation.get("hint_text", "请再考虑一下，换个角度")
                    await self._emit("hint", {"text": hint_text})
                    db.add(Message(interview_id=interview_id, question_id=question.id, role="agent", content=hint_text))
                    await db.commit()
                else:
                    question.status = "done"
                    await db.commit()
                    break

            # Dynamic question adjustment
            if evaluation.get("adjust_questions"):
                # Simple approach: skip remaining questions if candidate is very strong
                pass

    # ── Phase 3: REPORT ─────────────────────────────────────────

    async def _report(self, interview_id: int, ctx: dict, db: AsyncSession):
        from models.question import Question
        from models.message import Message
        from models.report import Report

        iv = ctx["interview"]

        msgs_result = await db.execute(
            select(Message).where(Message.interview_id == interview_id).order_by(Message.created_at)
        )
        messages = list(msgs_result.scalars().all())
        conversation = "\n".join([f"[{m.role}] {m.content}" for m in messages])

        qs_result = await db.execute(
            select(Question).where(Question.interview_id == interview_id).order_by(Question.order)
        )
        questions = list(qs_result.scalars().all())
        evals = "\n".join([f"Q{q.order}: {q.text}\n评估: {q.evaluation_json or '无'}" for q in questions])

        dims_json = json.dumps(ctx["strategy"]["dimensions"], ensure_ascii=False)

        report_text = await self.llm.chat(
            system_prompt="输出合法JSON，不要包含代码块标记。",
            user_message=PROMPT_REPORT.format(
                company=iv.company, position=iv.position, level=iv.level,
                dimensions=dims_json, conversation=conversation, evaluations=evals,
            ),
            reasoning_effort="high",
        )
        report_data = json.loads(report_text)

        report = Report(
            interview_id=interview_id,
            total_score=report_data["total_score"],
            dimensions_json=json.dumps(report_data["dimensions"], ensure_ascii=False),
            strengths_json=json.dumps(report_data["strengths"], ensure_ascii=False),
            weaknesses_json=json.dumps(report_data["weaknesses"], ensure_ascii=False),
            suggestions_json=json.dumps(report_data["suggestions"], ensure_ascii=False),
            summary=report_data["summary"],
        )
        db.add(report)

        iv.total_score = report_data["total_score"]
        iv.status = "completed"
        iv.report_generated = True
        iv.completed_at = dt.now()
        await db.commit()
        await db.refresh(report)

        await self._emit("complete", {"interview_id": interview_id, "report_id": report.id})
        return report

    # ── Phase 4: EXTRACT ────────────────────────────────────────

    async def _extract_library(self, interview_id: int, ctx: dict, report, db: AsyncSession):
        from models.message import Message
        from models.library import LibraryItem

        iv = ctx["interview"]

        msgs_result = await db.execute(
            select(Message).where(Message.interview_id == interview_id).order_by(Message.created_at)
        )
        messages = list(msgs_result.scalars().all())
        conversation = "\n".join([f"[{m.role}] {m.content}" for m in messages])

        report_summary = json.dumps({
            "strengths": json.loads(report.strengths_json),
            "weaknesses": json.loads(report.weaknesses_json),
            "suggestions": json.loads(report.suggestions_json),
            "summary": report.summary,
        }, ensure_ascii=False)

        extract_text = await self.llm.chat(
            system_prompt="输出合法JSON数组，不要包含代码块标记。",
            user_message=PROMPT_EXTRACT_LIBRARY.format(
                company=iv.company, conversation=conversation, report_summary=report_summary,
            ),
            reasoning_effort="high",
        )
        items = json.loads(extract_text)

        for item_data in items:
            item = LibraryItem(interview_id=interview_id, **item_data)
            db.add(item)
        await db.commit()
        logger.info(f"Extracted {len(items)} library items from interview {interview_id}")

    # ── Internal helpers ─────────────────────────────────────────

    async def _wait_for_answer(self) -> str:
        if self._end_signal and self._end_signal.is_set():
            return ""
        try:
            answer = await asyncio.wait_for(self._answer_queue.get(), timeout=600)  # 10 min timeout
            return answer
        except asyncio.TimeoutError:
            return ""


# ── In-memory agent registry for SSE endpoints ─────────────────
_agent_registry: dict[int, InterviewAgent] = {}
