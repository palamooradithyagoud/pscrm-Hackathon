"""Inspect questions where options_json or correct_answer contains 'i' or fraction anomalies."""

import json
import os
from pathlib import Path
import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

# 1. Check NUMERICAL correct_answer that is non-numeric
num_rows = conn.execute(
    "SELECT id, subject, correct_answer, LEFT(content_latex, 100) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL'"
).fetchall()
non_num = []
for qid, subj, ans, txt in num_rows:
    try:
        float(str(ans).strip())
    except ValueError:
        non_num.append((qid, subj, ans, txt))

print(f"Verified NUMERICAL with non-float correct_answer: {len(non_num)}")
for r in non_num[:10]:
    print(" ", r)

# 2. Check options_json values that are literally 'i' or contain weird '/i' / fraction patterns
mcq_rows = conn.execute(
    "SELECT id, subject, options_json, correct_answer, RIGHT(COALESCE(solution_latex, ''), 120) FROM questions WHERE is_verified = TRUE AND options_json IS NOT NULL"
).fetchall()

opt_i = []
for qid, subj, opts, ans, sol in mcq_rows:
    if isinstance(opts, dict):
        vals = [str(v).strip() for v in opts.values()]
        if any(v == "i" or v == "I" for v in vals):
            opt_i.append((qid, subj, opts, ans, sol))

print(f"\nVerified MCQ with option value == 'i'/'I': {len(opt_i)}")
for r in opt_i[:10]:
    print(" ", r[0], r[1], "opts=", r[2], "ans=", r[3], "sol_tail=", repr(r[4]))

conn.close()
