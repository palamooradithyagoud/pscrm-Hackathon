"""Import JEE Main PYQs from a CSV or ZIP archive into Supabase PostgreSQL."""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import sys
import zipfile
from pathlib import Path
from typing import Any

import psycopg
from dotenv import load_dotenv

DIFFICULTY_MAP = {
    "easy": "Basic",
    "basic": "Basic",
    "medium": "Intermediate",
    "moderate": "Intermediate",
    "moderate]": "Intermediate",
    "intermediate": "Intermediate",
    "tough": "Advanced",
    "hard": "Advanced",
    "advanced": "Advanced",
}

EXPECTED_TIME_BY_DIFFICULTY = {
    "Basic": 90,
    "Intermediate": 120,
    "Advanced": 150,
}


def clean_str(val: str | None) -> str | None:
    if val is None:
        return None
    stripped = val.strip()
    if not stripped or stripped.lower() == "null":
        return None
    return stripped


def clean_bool(val: str | None, default: bool = True) -> bool:
    s = clean_str(val)
    if s is None:
        return default
    return s.lower() in {"true", "t", "1", "yes"}


def clean_int(val: str | None, default: int | None = None) -> int | None:
    s = clean_str(val)
    if s is None:
        return default
    try:
        return int(float(s))
    except ValueError:
        return default


def normalize_difficulty(val: str | None) -> str:
    s = (clean_str(val) or "Intermediate").lower()
    return DIFFICULTY_MAP.get(s, "Intermediate")


def normalize_question_type(val: str | None) -> str:
    s = (clean_str(val) or "MCQ").upper()
    if s in {"NUMERIC", "NUMERICAL", "INTEGER"}:
        return "NUMERICAL"
    return "MCQ"


def parse_options(val: str | None) -> str | None:
    s = clean_str(val)
    if s is None:
        return None
    try:
        parsed = json.loads(s)
        return json.dumps(parsed, ensure_ascii=False)
    except json.JSONDecodeError:
        return None


def iter_csv_rows(source_path: Path) -> list[dict[str, Any]]:
    if source_path.suffix.lower() == ".zip":
        with zipfile.ZipFile(source_path, "r") as zf:
            csv_names = [n for n in zf.namelist() if n.lower().endswith(".csv")]
            if not csv_names:
                raise FileNotFoundError(f"No CSV file found inside {source_path}")
            with zf.open(csv_names[0], "r") as raw:
                text_stream = io.TextIOWrapper(raw, encoding="utf-8-sig")
                return list(csv.DictReader(text_stream))
    else:
        with source_path.open("r", encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))


def main() -> None:
    parser = argparse.ArgumentParser(description="Import PYQs into Supabase PostgreSQL")
    parser.add_argument("source", type=Path, help="Path to .zip or .csv file")
    args = parser.parse_args()

    backend_dir = Path(__file__).resolve().parent.parent
    load_dotenv(backend_dir / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        print("ERROR: DATABASE_URL not set in backend/.env", file=sys.stderr)
        sys.exit(1)

    raw_rows = iter_csv_rows(args.source)
    print(f"Loaded {len(raw_rows)} rows from {args.source.name}")

    records = []
    for row in raw_rows:
        difficulty = normalize_difficulty(row.get("difficulty"))
        q_type = normalize_question_type(row.get("question_type"))
        exam_code = (clean_str(row.get("exam")) or "JEE_MAIN").upper()
        marks_correct = 4.0 if exam_code in {"JEE_MAIN", "NEET", "JEE_ADVANCED"} else 1.0
        marks_incorrect = -1.0 if exam_code in {"JEE_MAIN", "NEET", "JEE_ADVANCED"} else 0.0

        records.append(
            (
                clean_str(row.get("id")),
                exam_code,
                clean_str(row.get("subject")) or "General",
                clean_str(row.get("chapter")) or "General",
                clean_str(row.get("topic")) or "Uncategorized",
                clean_int(row.get("year")),
                clean_str(row.get("shift")),
                difficulty,
                q_type,
                EXPECTED_TIME_BY_DIFFICULTY[difficulty],
                marks_correct,
                marks_incorrect,
                clean_str(row.get("question_latex")) or "",
                parse_options(row.get("options_json")),
                clean_str(row.get("correct_option")) or "",
                clean_str(row.get("written_solution_latex")),
                clean_str(row.get("video_url")),
                clean_str(row.get("paper_source")),
                clean_str(row.get("image_url")),
                clean_str(row.get("hint")),
                clean_int(row.get("repeat_frequency"), 1) or 1,
                clean_bool(row.get("is_verified"), True),
                clean_bool(row.get("answer_verified"), True),
            )
        )

    upsert_sql = """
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
        ON CONFLICT (id) DO UPDATE SET
            exam_code = EXCLUDED.exam_code,
            subject = EXCLUDED.subject,
            chapter = EXCLUDED.chapter,
            topic = EXCLUDED.topic,
            year = EXCLUDED.year,
            shift = EXCLUDED.shift,
            difficulty = EXCLUDED.difficulty,
            question_type = EXCLUDED.question_type,
            expected_time_seconds = EXCLUDED.expected_time_seconds,
            marks_correct = EXCLUDED.marks_correct,
            marks_incorrect = EXCLUDED.marks_incorrect,
            content_latex = EXCLUDED.content_latex,
            options_json = EXCLUDED.options_json,
            correct_answer = EXCLUDED.correct_answer,
            solution_latex = EXCLUDED.solution_latex,
            video_solution_url = EXCLUDED.video_solution_url,
            paper_source = EXCLUDED.paper_source,
            image_url = EXCLUDED.image_url,
            hint = EXCLUDED.hint,
            repeat_frequency = EXCLUDED.repeat_frequency,
            is_verified = EXCLUDED.is_verified,
            answer_verified = EXCLUDED.answer_verified;
    """

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.executemany(upsert_sql, records)
        conn.commit()

    print(f"Successfully imported/updated {len(records)} questions.")


if __name__ == "__main__":
    main()
