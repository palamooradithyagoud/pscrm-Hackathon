"""Health and database connectivity endpoints."""

from fastapi import APIRouter, HTTPException

from app.core.database import check_database_health

router = APIRouter(tags=["Health"])


@router.get("/health/db")
async def health_check() -> dict[str, str]:
    """Verify API and PostgreSQL database connectivity."""
    try:
        db_ok = await check_database_health()
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database connection failed: {exc}") from exc

    if not db_ok:
        raise HTTPException(status_code=503, detail="Database health check returned false")

    return {"status": "ok", "database": "connected"}
