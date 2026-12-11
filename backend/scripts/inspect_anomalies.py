"""Inspect anomalies in MCQ without options and NUMERICAL with options."""

import os
import re
from pathlib import Path
import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

mcq_no_opts = conn.execute(
    """
    SELECT id, subject, content_latex, correct_answer, image_url IS NOT NULL, solution_latex
    FROM questions
    WHERE is_verified = TRUE AND question_type = 'MCQ'
      AND (options_json IS NULL OR options_json = '{}'::jsonb)
    """
).fetchall()

has_possible_ans = sum(1 for r in mcq_no_opts if "Possible Answers" in (r[2] or ""))
has_image = sum(1 for r in mcq_no_opts if r[4])
print(f"MCQ no options ({len(mcq_no_opts)}): has_possible_ans={has_possible_ans}, has_image={has_image}")
for r in mcq_no_opts[:5]:
    print("  sample mcq_no_opts:", r[0], r[1], "ans=", r[3], "img=", r[4], "text=", repr((r[2] or "")[:100]))

num_with_opts = conn.execute(
    """
    SELECT id, subject, correct_answer, options_json
    FROM questions
    WHERE is_verified = TRUE AND question_type = 'NUMERICAL'
      AND options_json IS NOT NULL AND options_json != '{}'::jsonb
    """
).fetchall()
print(f"\nNUMERICAL with options ({len(num_with_opts)}):")
for r in num_with_opts[:5]:
    print("  sample num_with_opts:", r[0], r[1], "ans=", r[2], "opts=", str(r[3])[:120])

conn.close()
