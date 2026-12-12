"""Unified FastAPI application entrypoint (Mux Video + Phase 1 Practice & Doubt Queue)."""

from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from pydantic import BaseModel, HttpUrl

from .config import Settings as MuxSettings, get_settings as get_mux_settings
from .core.config import get_settings as get_core_settings
from .mux_quiz import ReelsQuizRequest, ReelsQuizResponse, generate_reels_quiz
from .mux_service import MuxService
from .routers.ai import router as ai_router
from .routers.auth import router as auth_router
from .routers.doubts import router as doubts_router
from .routers.friend_mocks import router as friend_mocks_router
from .routers.health import router as health_router
from .routers.mocks import router as mocks_router
from .routers.pyqs import router as pyqs_router

BACKEND_ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIST_CANDIDATES = (
    BACKEND_ROOT / "frontend_dist",
    BACKEND_ROOT.parent / "frontend" / "dist",
)


def _resolve_frontend_dist() -> Optional[Path]:
    for candidate in FRONTEND_DIST_CANDIDATES:
        if (candidate / "index.html").is_file():
            return candidate.resolve()
    return None


class CreateAssetRequest(BaseModel):
    url: HttpUrl
    title: Optional[str] = None


class CreateUploadRequest(BaseModel):
    cors_origin: Optional[str] = None
    title: Optional[str] = None


def create_app() -> FastAPI:
    core_settings = get_core_settings()
    mux_settings = get_mux_settings()
    allowed_origins = list(dict.fromkeys([*mux_settings.cors_origins, *core_settings.cors_origin_list]))

    app = FastAPI(
        title="RankUp API",
        description="FastAPI backend for RankUp with Mux Video, Segregated PYQs, and Doubt Queue.",
        version="1.0.0",
        debug=core_settings.DEBUG,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router, prefix="/api")
    app.include_router(auth_router, prefix="/api")
    app.include_router(pyqs_router, prefix="/api")
    app.include_router(doubts_router, prefix="/api")
    app.include_router(mocks_router, prefix="/api")
    app.include_router(friend_mocks_router, prefix="/api")
    app.include_router(ai_router, prefix="/api")

    def get_mux_service(cfg: MuxSettings = Depends(get_mux_settings)) -> MuxService:
        return MuxService(cfg)

    frontend_dist = _resolve_frontend_dist()
    remote_frontend_url = core_settings.FRONTEND_BASE_URL.strip().rstrip("/")
    has_remote_frontend = bool(
        remote_frontend_url
        and not any(host in remote_frontend_url for host in ("localhost", "127.0.0.1"))
    )

    @app.get("/", include_in_schema=False)
    async def root_landing_page():
        """Serve the RankUp React landing page (or redirect to Vercel frontend if configured)."""
        if frontend_dist is not None:
            return FileResponse(frontend_dist / "index.html")
        if has_remote_frontend:
            return RedirectResponse(url=remote_frontend_url, status_code=307)
        return JSONResponse({"status": "ok", "service": "RankUp API"})

    @app.get("/api/health")
    async def health(cfg: MuxSettings = Depends(get_mux_settings)) -> Dict[str, Any]:
        return {
            "status": "ok",
            "mux_data_configured": bool(cfg.mux_env_key.strip()),
            "mux_video_api_configured": cfg.is_video_api_configured,
        }

    @app.get("/api/mux/config")
    async def mux_config(cfg: MuxSettings = Depends(get_mux_settings)) -> Dict[str, Any]:
        """Expose public Mux Data envKey and playback configuration."""
        return {
            "envKey": cfg.mux_env_key.strip(),
            "videoApiConfigured": cfg.is_video_api_configured,
            "defaultPlaybackId": cfg.mux_default_playback_id.strip(),
            "lessons": [],
        }

    @app.get("/api/mux/assets")
    async def list_mux_assets(
        limit: int = Query(default=20, ge=1, le=50),
        cfg: MuxSettings = Depends(get_mux_settings),
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        if not cfg.is_video_api_configured:
            return {
                "configured": False,
                "envKey": cfg.mux_env_key.strip(),
                "items": [],
                "message": (
                    "MUX_TOKEN_ID and MUX_TOKEN_SECRET are not set in backend/.env. "
                    "Add them to manage and list your Mux Video assets."
                ),
            }
        items = await mux.list_assets(limit=limit)
        return {
            "configured": True,
            "envKey": cfg.mux_env_key.strip(),
            "items": items,
        }

    @app.get("/api/mux/assets/{asset_id}")
    async def get_mux_asset(
        asset_id: str,
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        return {"data": await mux.get_asset(asset_id)}

    @app.post("/api/mux/assets", status_code=201)
    async def create_mux_asset(
        body: CreateAssetRequest,
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        created = await mux.create_asset_from_url(str(body.url), title=body.title)
        return {"data": created}

    @app.delete("/api/mux/assets/{asset_id}")
    async def delete_mux_asset(
        asset_id: str,
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        return await mux.delete_asset(asset_id)

    @app.post("/api/mux/uploads", status_code=201)
    async def create_mux_upload(
        body: CreateUploadRequest,
        cfg: MuxSettings = Depends(get_mux_settings),
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        origin = body.cors_origin or (cfg.cors_origins[0] if cfg.cors_origins else "*")
        upload = await mux.create_direct_upload(cors_origin=origin, title=body.title)
        return {"data": upload}

    @app.get("/api/mux/uploads/{upload_id}")
    async def get_mux_upload(
        upload_id: str,
        mux: MuxService = Depends(get_mux_service),
    ) -> Dict[str, Any]:
        return {"data": await mux.get_upload(upload_id)}

    @app.post("/api/mux/reels-quiz", response_model=ReelsQuizResponse)
    async def create_mux_reels_quiz(body: ReelsQuizRequest) -> ReelsQuizResponse:
        """Generate a 3-question quiz grounded in the previous 3 Mux Trick Bits videos."""
        return await generate_reels_quiz(body)

    if frontend_dist is not None:
        @app.get("/{full_path:path}", include_in_schema=False)
        async def spa_fallback(full_path: str):
            """Serve built frontend assets or fall back to index.html for client-side routes."""
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="API route not found")
            if full_path:
                target = (frontend_dist / full_path).resolve()
                if target.is_relative_to(frontend_dist) and target.is_file():
                    return FileResponse(target)
            return FileResponse(frontend_dist / "index.html")

    return app


app = create_app()
