"""FastAPI application entry point."""
import os
import sys
import logging
from logging.handlers import RotatingFileHandler
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from config import settings

# ── Logging: console + rotating file ──────────────────────────
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
os.makedirs(LOG_DIR, exist_ok=True)
LOG_FILE = os.path.join(LOG_DIR, "server.log")

fmt = logging.Formatter(
    "%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)

# Root logger — capture all
root = logging.getLogger()
root.setLevel(settings.log_level.upper())

# Console handler
console = logging.StreamHandler(sys.stdout)
console.setLevel(settings.log_level.upper())
console.setFormatter(fmt)

# File handler — rotate at 10MB, keep 3 backups
file_handler = RotatingFileHandler(LOG_FILE, maxBytes=10 * 1024 * 1024, backupCount=3, encoding="utf-8")
file_handler.setLevel(logging.DEBUG)  # file always at DEBUG for full trace
file_handler.setFormatter(fmt)

# Replace any existing handlers
root.handlers.clear()
root.addHandler(console)
root.addHandler(file_handler)

logger = logging.getLogger("mockinterview")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting MockInterview server...")
    await init_db()
    logger.info("Database initialized")

    # Initialize MCP Manager
    import agent.mcp_client as mcp_mod
    mcp = mcp_mod.MCPClientManager()
    try:
        import sys, os
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        await mcp.connect("web-search", sys.executable, ["-m", "mcp_servers.web_search.server"], cwd=backend_dir)
        logger.info("MCP web-search server connected")
    except Exception as e:
        logger.warning(f"MCP web-search server not available (non-blocking): {e}")
    mcp_mod._mcp_manager = mcp

    # Pre-initialize LLM client
    from agent.llm_client import get_llm_client
    get_llm_client()

    yield

    await mcp.cleanup()
    logger.info("Shutting down...")


app = FastAPI(title="MockInterview", version="1.0.0", lifespan=lifespan)

# Error handlers
from errors import AppError, app_error_handler, unhandled_error_handler
app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(Exception, unhandled_error_handler)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


# API Routers
from routers.resumes import router as resumes_router
from routers.interviews import router as interviews_router
from routers.reports import router as reports_router
from routers.library import router as library_router

app.include_router(resumes_router)
app.include_router(interviews_router)
app.include_router(reports_router)
app.include_router(library_router)
