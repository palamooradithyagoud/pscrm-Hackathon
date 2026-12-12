"""One-shot script to index verified Supabase PYQs into Upstash Vector."""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import AsyncSessionLocal  # noqa: E402
from app.services.ai_rag import sync_questions_to_upstash  # noqa: E402


async def main() -> None:
    if AsyncSessionLocal is None:
        raise RuntimeError("DATABASE_URL is not configured in backend/.env")

    async with AsyncSessionLocal() as db:
        result = await sync_questions_to_upstash(db=db, exam_code="JEE_MAIN", batch_size=100)
        print("Upstash sync completed:", result)


if __name__ == "__main__":
    asyncio.run(main())
