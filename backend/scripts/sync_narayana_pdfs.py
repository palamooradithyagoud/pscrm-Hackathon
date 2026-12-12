"""CLI script to extract, chunk, and upsert study PDFs into Upstash Vector."""

from __future__ import annotations

import argparse
import asyncio
from pathlib import Path
import sys

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.pdf_rag import NARAYANA_NAMESPACE, sync_pdf_folder_to_upstash  # noqa: E402

DEFAULT_PDF_FOLDER = Path(
    r"C:\Startup 2\rag db\Narayana Mathematics MLM - Booklet 2 Proofs and Standard Results"
)


async def main() -> None:
    parser = argparse.ArgumentParser(description="Embed Narayana MLM PDFs into Upstash Vector.")
    parser.add_argument("--folder", type=Path, default=DEFAULT_PDF_FOLDER)
    parser.add_argument("--namespace", type=str, default=NARAYANA_NAMESPACE)
    parser.add_argument("--batch-size", type=int, default=60)
    parser.add_argument("--max-chars", type=int, default=1350)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    print(f"Starting Narayana PDF vector sync (dry_run={args.dry_run})...", flush=True)
    result = await sync_pdf_folder_to_upstash(
        folder=args.folder,
        namespace=args.namespace,
        batch_size=args.batch_size,
        max_chars=args.max_chars,
        dry_run=args.dry_run,
    )
    print("Narayana PDF Vector Sync Result:", flush=True)
    for f in result.get("files", []):
        print(f"  - [{f['subject']}] {f['booklet']}: {f['chunk_count']} chunks", flush=True)
    summary = {k: v for k, v in result.items() if k != "files"}
    print("Summary:", summary, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
