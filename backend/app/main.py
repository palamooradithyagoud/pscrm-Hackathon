from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

from .config import Settings, get_settings
from .mux_service import MuxService

SAMPLE_LESSONS: List[Dict[str, str]] = [
    {
        "id": "jee-phy-modern",
        "title": "Modern Physics · Dual Nature & Photoelectric Effect",
        "subject": "Physics",
        "chapter": "Modern Physics",
        "durationLabel": "04:12",
    },
    {
        "id": "jee-chem-coord",
        "title": "Coordination Compounds · Crystal Field Splitting",
        "subject": "Chemistry",
        "chapter": "Coordination Compounds",
        "durationLabel": "05:30",
    },
    {
        "id": "jee-math-vec3d",
        "title": "Vectors & 3D · Shortest Distance Between Skew Lines",
        "subject": "Mathematics",
        "chapter": "Vectors & 3D Geometry",
        "durationLabel": "03:48",
    },
]


class CreateAssetRequest(BaseModel):
    url: HttpUrl
    title: Optional[str] = None


class CreateUploadRequest(BaseModel):
    cors_origin: Optional[str] = None
    title: Optional[str] = None


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="RankUp API",
        description="FastAPI backend for RankUp with Mux Video & Mux Data integration.",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    def get_mux_service(cfg: Settings = Depends(get_settings)) -> MuxService:
        return MuxService(cfg)

    @app.get("/api/health")
    async def health(cfg: Settings = Depends(get_settings)) -> Dict[str, Any]:
        return {
            "status": "ok",
            "mux_data_configured": bool(cfg.mux_env_key.strip()),
            "mux_video_api_configured": cfg.is_video_api_configured,
        }

    @app.get("/api/mux/config")
    async def mux_config(cfg: Settings = Depends(get_settings)) -> Dict[str, Any]:
        """Expose public Mux Data envKey and sample playback configuration."""
        lessons = [
            {**lesson, "playbackId": cfg.mux_default_playback_id}
            for lesson in SAMPLE_LESSONS
        ]
        return {
            "envKey": cfg.mux_env_key.strip(),
            "videoApiConfigured": cfg.is_video_api_configured,
            "defaultPlaybackId": cfg.mux_default_playback_id,
            "lessons": lessons,
        }

    @app.get("/api/mux/assets")
    async def list_mux_assets(
        limit: int = Query(default=20, ge=1, le=50),
        cfg: Settings = Depends(get_settings),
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
        cfg: Settings = Depends(get_settings),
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

    return app


app = create_app()
