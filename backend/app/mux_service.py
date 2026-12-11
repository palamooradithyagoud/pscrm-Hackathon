from typing import Any, Dict, List, Optional

import httpx
from fastapi import HTTPException

from .config import Settings

MUX_API_BASE = "https://api.mux.com/video/v1"


class MuxService:
    """Async client wrapper for Mux Video API v1."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def _require_video_credentials(self) -> tuple[str, str]:
        if not self._settings.is_video_api_configured:
            raise HTTPException(
                status_code=503,
                detail=(
                    "Mux Video API credentials (MUX_TOKEN_ID and MUX_TOKEN_SECRET) are not "
                    "configured in backend/.env. Mux Data playback analytics is active via MUX_ENV_KEY."
                ),
            )
        return self._settings.mux_token_id.strip(), self._settings.mux_token_secret.strip()

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: Optional[Dict[str, Any]] = None,
        json_body: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        auth = self._require_video_credentials()
        url = f"{MUX_API_BASE}{path}"

        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                response = await client.request(
                    method,
                    url,
                    auth=auth,
                    params=params,
                    json=json_body,
                    headers={"Content-Type": "application/json"},
                )
        except httpx.HTTPError as exc:
            raise HTTPException(status_code=502, detail=f"Failed to reach Mux API: {exc}") from exc

        if response.status_code == 204:
            return {"deleted": True}

        try:
            payload = response.json()
        except ValueError:
            payload = {"raw": response.text}

        if response.status_code >= 400:
            detail = payload.get("error", {}).get("messages") if isinstance(payload, dict) else None
            raise HTTPException(
                status_code=response.status_code,
                detail=detail or payload,
            )
        return payload

    @staticmethod
    def simplify_asset(asset: Dict[str, Any]) -> Dict[str, Any]:
        """Extract playback IDs and status fields needed by the frontend."""
        playback_ids = asset.get("playback_ids") or []
        public_playback = next(
            (p.get("id") for p in playback_ids if p.get("policy") == "public" and p.get("id")),
            playback_ids[0].get("id") if playback_ids else None,
        )
        return {
            "id": asset.get("id"),
            "status": asset.get("status"),
            "duration": asset.get("duration"),
            "aspect_ratio": asset.get("aspect_ratio"),
            "created_at": asset.get("created_at"),
            "passthrough": asset.get("passthrough"),
            "playback_id": public_playback,
            "playback_ids": playback_ids,
        }

    async def list_assets(self, limit: int = 20) -> List[Dict[str, Any]]:
        data = await self._request("GET", "/assets", params={"limit": limit})
        raw_assets = data.get("data") or []
        return [self.simplify_asset(item) for item in raw_assets]

    async def get_asset(self, asset_id: str) -> Dict[str, Any]:
        data = await self._request("GET", f"/assets/{asset_id}")
        return self.simplify_asset(data.get("data") or {})

    async def create_asset_from_url(self, video_url: str, title: Optional[str] = None) -> Dict[str, Any]:
        body: Dict[str, Any] = {
            "input": [{"url": video_url}],
            "playback_policy": ["public"],
        }
        if title:
            body["passthrough"] = title
        data = await self._request("POST", "/assets", json_body=body)
        return self.simplify_asset(data.get("data") or {})

    async def delete_asset(self, asset_id: str) -> Dict[str, Any]:
        return await self._request("DELETE", f"/assets/{asset_id}")

    async def create_direct_upload(
        self,
        cors_origin: str,
        title: Optional[str] = None,
    ) -> Dict[str, Any]:
        new_asset_settings: Dict[str, Any] = {"playback_policy": ["public"]}
        if title:
            new_asset_settings["passthrough"] = title
        body = {
            "cors_origin": cors_origin,
            "new_asset_settings": new_asset_settings,
        }
        data = await self._request("POST", "/uploads", json_body=body)
        upload = data.get("data") or {}
        return {
            "id": upload.get("id"),
            "url": upload.get("url"),
            "status": upload.get("status"),
            "timeout": upload.get("timeout"),
        }

    async def get_upload(self, upload_id: str) -> Dict[str, Any]:
        data = await self._request("GET", f"/uploads/{upload_id}")
        upload = data.get("data") or {}
        return {
            "id": upload.get("id"),
            "status": upload.get("status"),
            "asset_id": upload.get("asset_id"),
            "error": upload.get("error"),
        }
