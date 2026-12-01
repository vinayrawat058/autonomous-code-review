"""
FastAPI application entrypoint.

From the backend folder:
    .venv\\Scripts\\python.exe -m uvicorn app.main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import agent, github_app_setup, github_webhook
from app.core.config import settings

app = FastAPI(
    title="Agentic PR Review Studio",
    version="0.2.0",
    description="Backend API for agentic Python PR review, security audit, and refactoring (Python only).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agent.router, prefix="/api/agent", tags=["agent"])
app.include_router(github_webhook.router, prefix="/api/github", tags=["github"])
app.include_router(github_app_setup.router, prefix="/api/github", tags=["github-setup"])


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
