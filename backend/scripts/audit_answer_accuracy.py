"""Audit answer_verified, correct_answer formats, and solution vs correct_answer mismatches."""

import os
import re
from collections import Counter
from pathlib import Path

import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

print("answer_verified counts (among is_verified=TRUE):")
for row in conn.execute(
    "SELECT answer_verified, COUNT(*) FROM questions WHERE is_verified = TRUE GROUP BY answer_verified"
).fetchall():
    print(" ", row)

print("\nDistinct MCQ correct_answer values:")
print(
    conn.execute(
        "SELECT correct_answer, COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' GROUP BY correct_answer ORDER BY COUNT(*) DESC"
    ).fetchall()
)

print("\nDistinct options_json key sets in MCQ:")
key_sets = Counter()
for (opts,) in conn.execute(
    "SELECT options_json FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND options_json IS NOT NULL"
).fetchall():
    key_sets[tuple(sorted(opts.keys()))] += 1
print(" ", dict(key_sets))

# Check if solution_latex explicitly mentions a different option like "Option (A)" / "Ans. (B)" / "Correct option: C"
sol_rows = conn.execute(
    """
    SELECT id, subject, year, correct_answer, RIGHT(solution_latex, 150)
    FROM questions
    WHERE is_verified = TRUE AND question_type = 'MCQ' AND solution_latex IS NOT NULL
    """
).fetchall()

ans_pat = re.compile(r"(?:Ans(?:wer)?|Correct\s*(?:option|answer))\s*[:.\-]?\s*\(?([A-D])\)?", re.IGNORECASE)
mismatches = []
for qid, subj, yr, ans, tail in sol_rows:
    m = ans_pat.search(tail or "")
    if m and m.group(1).upper() != (ans or "").strip().upper():
        mismatches.append((qid, subj, yr, ans, m.group(1).upper(), tail))

print(f"\nMCQ where solution_latex explicitly states a DIFFERENT option letter: {len(mismatches)} (out of {len(sol_rows)} with solutions)")
for m in mismatches[:10]:
    print(" ", m[0], m[1], m[2], "DB_ans=", m[3], "SOL_ans=", m[4], "| tail=", repr(m[5][-90:]))

conn.close()
