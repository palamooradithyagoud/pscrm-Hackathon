"""Audit all questions in PostgreSQL for type, options, and answer consistency."""

import os
from pathlib import Path
import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

queries = [
    ("Total rows", "SELECT COUNT(*) FROM questions"),
    ("Verified rows", "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE"),
    (
        "1. MCQ with NULL/empty options_json",
        "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND (options_json IS NULL OR options_json = '{}'::jsonb)",
    ),
    (
        "2. MCQ with non-A/B/C/D answer",
        "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND UPPER(TRIM(correct_answer)) NOT IN ('A','B','C','D')",
    ),
    (
        "3. NUMERICAL with A/B/C/D answer",
        "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL' AND UPPER(TRIM(correct_answer)) IN ('A','B','C','D')",
    ),
    (
        "4. NUMERICAL with non-empty options_json",
        "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL' AND options_json IS NOT NULL AND options_json != '{}'::jsonb",
    ),
    (
        "5. Text contains 'Possible Answers'",
        "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND content_latex ILIKE '%Possible Answers%'",
    ),
]

for label, sql in queries:
    print(f"{label}: {conn.execute(sql).fetchone()[0]}")

conn.close()
