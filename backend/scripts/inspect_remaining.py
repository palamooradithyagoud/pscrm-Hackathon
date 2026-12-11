"""Inspect remaining 25 MCQ-no-options-no-image rows, 1 non-ABCD MCQ, and Possible Answers patterns."""

import os
import re
from pathlib import Path
import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

# 1. MCQ with non-ABCD answer
non_abcd = conn.execute(
    "SELECT id, subject, question_type, correct_answer, options_json IS NOT NULL, LEFT(content_latex, 120) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND UPPER(TRIM(correct_answer)) NOT IN ('A','B','C','D')"
).fetchall()
print("MCQ non-ABCD:", non_abcd)

# 2. MCQ with no options, no image, no Possible Answers
rem = conn.execute(
    """
    SELECT id, subject, correct_answer, LEFT(content_latex, 150)
    FROM questions
    WHERE is_verified = TRUE
      AND question_type = 'MCQ'
      AND (options_json IS NULL OR options_json = '{}'::jsonb)
      AND image_url IS NULL
      AND content_latex NOT ILIKE '%Possible Answers%'
    """
).fetchall()
print(f"\nRemaining MCQ no-opts no-img ({len(rem)}):")
for r in rem[:10]:
    print(" ", r[0], r[1], "ans=", r[2], "text=", repr(r[3]))

# 3. Check Possible Answers regex extraction on all 519 rows
pa_rows = conn.execute(
    "SELECT id, question_type, correct_answer, content_latex FROM questions WHERE is_verified = TRUE AND content_latex ILIKE '%Possible Answers%'"
).fetchall()
matched = 0
unmatched = []
for qid, qt, ans, txt in pa_rows:
    m = re.search(r"Possible\s*Answers\s*:\s*([+-]?\d+(?:\.\d+)?)", txt, re.IGNORECASE)
    if m:
        matched += 1
    else:
        unmatched.append((qid, qt, ans, txt[-120:]))

print(f"\nPossible Answers total={len(pa_rows)}, numeric_matched={matched}, unmatched={len(unmatched)}")
for u in unmatched[:5]:
    print("  unmatched:", u[0], u[1], "ans=", u[2], "tail=", repr(u[3]))

conn.close()
