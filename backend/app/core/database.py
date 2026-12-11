"""Async SQLAlchemy engine and session management for Supabase PostgreSQL."""

from collections.abc import AsyncGenerator

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import get_settings

settings = get_settings()
db_url = settings.async_database_url

engine: AsyncEngine | None = (
    create_async_engine(
        db_url,
        echo=settings.DEBUG,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=10,
    )
    if db_url
    else None
)

AsyncSessionLocal = (
    async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )
    if engine is not None
    else None
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session per request."""
    if AsyncSessionLocal is None:
        raise HTTPException(
            status_code=503,
            detail="DATABASE_URL or POSTGRES_PASSWORD is not configured in backend/.env.",
        )
    async with AsyncSessionLocal() as session:
        yield session


async def check_database_health() -> bool:
    """Verify live PostgreSQL connectivity."""
    if engine is None:
        raise RuntimeError("DATABASE_URL or POSTGRES_PASSWORD is not configured in backend/.env.")
    async with engine.connect() as conn:
        result = await conn.execute(text("SELECT 1"))
        return result.scalar() == 1
