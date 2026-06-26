"""FastAPI application entry point."""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db
from config import settings

logging.basicConfig(level=settings.log_level.upper())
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
