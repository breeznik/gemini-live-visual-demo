"""Velo -- Voice AI Demo."""

from __future__ import annotations

import logging
from pathlib import Path
from contextlib import asynccontextmanager

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from src.routes import voice

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)

_app_dir = Path(__file__).resolve().parent.parent
# In production: /opt/velo/src/../frontend/dist. In dev: backend/src/../frontend/dist (doesn't exist, fine).
STATIC_DIR = _app_dir / "frontend" / "dist"
if not STATIC_DIR.is_dir():
    STATIC_DIR = _app_dir.parent / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Velo starting")
    yield
    logger.info("Velo shutting down")


app = FastAPI(title="Velo", lifespan=lifespan)

_origins = [os.getenv("FRONTEND_URL", "https://velo.corepackai.com")]
if os.getenv("ENVIRONMENT") == "development":
    _origins += ["http://localhost:5173", "http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(voice.router)


@app.get("/health")
async def health():
    return {"status": "ok"}


# Serve frontend static files (production)
if STATIC_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")

    @app.get("/")
    async def spa_root():
        return FileResponse(STATIC_DIR / "index.html")

    @app.get("/{path:path}")
    async def spa_fallback(path: str):
        """Serve index.html for all non-API routes (SPA)."""
        file = STATIC_DIR / path
        if file.is_file():
            return FileResponse(file)
        return FileResponse(STATIC_DIR / "index.html")
