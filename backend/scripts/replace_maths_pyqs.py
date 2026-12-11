"""Replace JEE_MAIN Mathematics questions in Supabase PostgreSQL with final_database_of_maths."""

from __future__ import annotations

import csv
import json
import os
import re
import uuid
from pathlib import Path

import psycopg
from dotenv import load_dotenv

PREFIX_META_RE = re.compile(r"^\[(\d{4})\s+([^\]]+)\]\s*")


def main() -> None:
    backend_dir = Path(__file__).resolve().parent.parent
    load_dotenv(backend_dir / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not set in backend/.env")

    csv_path = Path(
        r"C:\Users\mohammed ibrahim\.gemini\antigravity\brain\ba573f3f-4f66-4b4c-84ae-49ad2841c07d\.user_uploaded\media_1797004493233_757cb793"
    )
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        raw_rows = list(csv.DictReader(f))

    records = []
    skipped_empty = 0

    for row in raw_rows:
        correct_ans = (row.get("correct_option") or "").strip()
        if not correct_ans or correct_ans.lower() == "null":
            skipped_empty += 1
            continue

        q_type = (row.get("question_type") or "MCQ").strip().upper()
        if q_type not in {"MCQ", "NUMERICAL"}:
            q_type = "MCQ"

        raw_q = (row.get("question_latex") or "").strip()
        year = None
        shift = None
        m = PREFIX_META_RE.match(raw_q)
        if m:
            year = int(m.group(1))
            shift = m.group(2).strip()
            content_latex = raw_q[m.end() :].strip()
        else:
            content_latex = raw_q

        opts_raw = (row.get("options_json") or "").strip()
        opts_json = None
        if q_type == "MCQ" and opts_raw and opts_raw.lower() != "null":
            opts_json = json.dumps(json.loads(opts_raw), ensure_ascii=False)

        video_url = (row.get("video_url") or "").strip()
        if not video_url or video_url.lower() == "null":
            video_url = None

        records.append(
            (
                str(uuid.uuid4()),
                "JEE_MAIN",
                "Mathematics",
                (row.get("lesson") or "General").strip(),
                (row.get("topic") or "Uncategorized").strip(),
                year,
                shift,
                "Intermediate",
                q_type,
                120,
                4.0,
                -1.0,
                content_latex,
                opts_json,
                correct_ans,
                None,
                video_url,
                None,
                None,
                None,
                1,
                True,
                True,
            )
        )

    insert_sql = """
        INSERT INTO questions (
            id, exam_code, subject, chapter, topic, year, shift,
            difficulty, question_type, expected_time_seconds,
            marks_correct, marks_incorrect, content_latex, options_json,
            correct_answer, solution_latex, video_solution_url,
            paper_source, image_url, hint, repeat_frequency,
            is_verified, answer_verified
        ) VALUES (
            %s, %s, %s, %s, %s, %s, %s,
            %s, %s, %s,
            %s, %s, %s, %s::jsonb,
            %s, %s, %s,
            %s, %s, %s, %s,
            %s, %s
        )
    """

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.execute(
                "DELETE FROM questions WHERE exam_code = %s AND subject = %s",
                ("JEE_MAIN", "Mathematics"),
            )
            deleted = cur.rowcount
            cur.executemany(insert_sql, records)
        conn.commit()

        counts = conn.execute(
            """
            SELECT subject, question_type, COUNT(*)
            FROM questions
            WHERE is_verified = TRUE
            GROUP BY subject, question_type
            ORDER BY subject, question_type
            """
        ).fetchall()
        total_verified = conn.execute(
            "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE"
        ).fetchone()[0]

    print(f"Deleted old Mathematics rows: {deleted}")
    print(f"Inserted new Mathematics rows: {len(records)} (skipped {skipped_empty} blank-answer rows)")
    print(f"Total verified questions now: {total_verified}")
    for subj, qt, cnt in counts:
        print(f"  {subj} | {qt}: {cnt}")


if __name__ == "__main__":
    main()
