# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MockInterview is an AI-powered mock interview platform. Users upload resumes, configure target companies/positions, and an AI Agent generates personalized interviews with streaming Q&A, voice input, multi-dimensional scoring reports, and auto-generated knowledge libraries.

## Tech Stack

- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS v4 + Zustand
- **Backend:** Python 3.12 + FastAPI + SQLAlchemy 2.0 + SQLite (aiosqlite)
- **AI:** DeepSeek V4 Pro via OpenAI-compatible API
- **Search:** Self-built MCP Server — Bing HTML scraping + text extraction (zero API dependency)
- **Voice:** Web Speech API (browser-side, continuous recognition)
- **Language:** zh-CN (Chinese Simplified)

## Running the App

```bash
# 1. Set API key
export DEEPSEEK_API_KEY=sk-xxx
# Or create backend/.env with: DEEPSEEK_API_KEY=sk-xxx

# 2. One-click start
./start.sh

# 3. Or manual:
cd backend && pip install -r requirements.txt && python main.py    # :8080
cd frontend && npm install && npm run dev                           # :5173
```

## Running Tests

```bash
cd backend && python -m pytest tests/ -v
```

## Architecture

### Frontend (`frontend/`)

SPA with 8 pages under `src/pages/`, shared layout (`AppShell` + `Sidebar`), and feature components. State management via Zustand (`src/store/interview.ts` for the core interview session). API client in `src/lib/api.ts`. Design tokens from the prototype are mapped to Tailwind v4 `@theme` in `src/styles/index.css`. SVG icon sprite injected at runtime (`src/components/icons/Icons.tsx`).

### Backend (`backend/`)

FastAPI monolith with layered architecture:

- `models/` — SQLAlchemy ORM (6 tables: resumes, interviews, questions, messages, reports, library_items)
- `schemas/` — Pydantic request/response models with `field_serializer` for datetime
- `routers/` — Thin route layer: 14 REST + 3 SSE endpoints
- `services/` — Business logic (resume CRUD, interview CRUD, library CRUD, report queries)
- `services/resume_parser/` — PDF/DOCX → Markdown → LLM structurizer
- `agent/` — **Core**: `engine.py` (4-phase lifecycle), `llm_client.py` (DeepSeek), `mcp_client.py`, `prompts.py`
- `mcp_servers/web_search/` — FastMCP server with `web_search` + `web_fetch` tools
- `errors.py` — `AppError` hierarchy → `{code, userMessage, detail}` responses
- `config.py` — pydantic-settings from env vars (`.env` optional fallback)

### Agent Lifecycle (4 Phases)

1. **PREPARE** — WebSearch for company interview intel → LLM generates dynamic dimensions + question outlines
2. **EXECUTE** — Stream questions via SSE → wait for answer → evaluate → decide (pass/follow_up/hint)
3. **REPORT** — Generate multi-dimension scored report using same dimensions from Phase 1
4. **EXTRACT** — Extract knowledge points from conversation → populate library

### SSE Protocol

POST `/api/v1/interviews/{id}/start` starts the agent. GET `/api/v1/interviews/{id}/stream` connects the EventSource. Events: `start`, `token`, `question`, `evaluation`, `follow_up`, `hint`, `complete`, `agent_error`.

### Key Conventions

- All UI text in Chinese; all prompts in Chinese
- Frontend errors never expose HTTP codes — always `userMessage` strings
- Backend errors return `{code, userMessage, detail}` — `userMessage` shown to user, `detail` behind fold
- `front_end/` is the original HTML/CSS/JS prototype — **reference only**, not the running app
- Interview dimensions are dynamically generated per interview (never hardcoded)
- Follow-up questions limited to 2 rounds per question
- SQLite file at `backend/data/mockinterview.db`, logs at `backend/data/server.log`
