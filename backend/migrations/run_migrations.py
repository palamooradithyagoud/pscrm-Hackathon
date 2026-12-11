"""Run SQL migrations against Supabase PostgreSQL."""

from pathlib import Path
import os
import sys

import psycopg
from dotenv import load_dotenv


def main() -> None:
    backend_dir = Path(__file__).resolve().parent.parent
    load_dotenv(backend_dir / ".env")

    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        print("ERROR: DATABASE_URL is not set in backend/.env", file=sys.stderr)
        sys.exit(1)

    migrations_dir = Path(__file__).resolve().parent
    sql_files = sorted(migrations_dir.glob("*.sql"))
    if not sql_files:
        print("No SQL migration files found.")
        return

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            for sql_file in sql_files:
                print(f"Applying {sql_file.name}...")
                cur.execute(sql_file.read_text(encoding="utf-8"))
        conn.commit()

    print("All migrations applied successfully.")


if __name__ == "__main__":
    main()
