"""FastAPI application entrypoint for Phase 1 Execution Engine."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.core.config import get_settings
from app.routers.doubts import router as doubts_router
from app.routers.health import router as health_router
from app.routers.pyqs import router as pyqs_router

STATIC_DIR = Path(__file__).resolve().parent / "static"

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    debug=settings.DEBUG,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api")
app.include_router(pyqs_router, prefix="/api")
app.include_router(doubts_router, prefix="/api")


@app.get("/", include_in_schema=False)
@app.get("/practice", include_in_schema=False)
async def practice_preview() -> FileResponse:
    """Serve the standalone Practice Section preview UI."""
    return FileResponse(STATIC_DIR / "practice.html")


@app.get("/doubts", include_in_schema=False)
async def doubts_preview() -> FileResponse:
    """Serve the standalone Doubt Queue preview UI."""
    return FileResponse(STATIC_DIR / "doubts.html")
