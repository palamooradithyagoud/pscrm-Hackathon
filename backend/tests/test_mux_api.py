import asyncio
from contextlib import contextmanager
import httpx

from app.config import Settings, get_settings
from app.main import app


@contextmanager
def _override_settings(settings: Settings):
    app.dependency_overrides[get_settings] = lambda: settings
    try:
        yield
    finally:
        app.dependency_overrides.clear()


def _request(method: str, path: str, json_body=None) -> httpx.Response:
    async def _call() -> httpx.Response:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, path, json=json_body)

    return asyncio.run(_call())


def test_health_and_mux_config():
    fake_settings = Settings(
        _env_file=None,
        mux_env_key="test_mux_env_key",
        mux_token_id="",
        mux_token_secret="",
    )
    with _override_settings(fake_settings):
        health = _request("GET", "/api/health")
        assert health.status_code == 200
        assert health.json() == {
            "status": "ok",
            "mux_data_configured": True,
            "mux_video_api_configured": False,
        }

        cfg = _request("GET", "/api/mux/config")
        assert cfg.status_code == 200
        body = cfg.json()
        assert body["envKey"] == "test_mux_env_key"
        assert body["videoApiConfigured"] is False
        assert body["defaultPlaybackId"] == ""
        assert body["lessons"] == []


def test_mux_assets_and_uploads_without_video_token():
    fake_settings = Settings(
        _env_file=None,
        mux_env_key="test_mux_env_key",
        mux_token_id="",
        mux_token_secret="",
    )
    with _override_settings(fake_settings):
        assets = _request("GET", "/api/mux/assets")
        assert assets.status_code == 200
        assert assets.json()["configured"] is False
        assert assets.json()["items"] == []

        upload = _request("POST", "/api/mux/uploads", json_body={"title": "Demo Lecture"})
        assert upload.status_code == 503
        assert "MUX_TOKEN_ID" in upload.json()["detail"]
