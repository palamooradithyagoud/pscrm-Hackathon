"""Audit the uploaded final_database_of_maths CSV for structural and answer-key quality."""

import csv
import json
import re
from collections import Counter
from pathlib import Path

p = Path(
    r"C:\Users\mohammed ibrahim\.gemini\antigravity\brain\ba573f3f-4f66-4b4c-84ae-49ad2841c07d\.user_uploaded\media_1797004493233_757cb793"
)

with p.open("r", encoding="utf-8-sig", newline="") as f:
    rows = list(csv.DictReader(f))

print(f"Total rows: {len(rows)}")
print("Columns:", list(rows[0].keys()) if rows else [])
print("Subjects:", Counter(r["subject"] for r in rows))
print("Question types:", Counter(r["question_type"] for r in rows))
print("Lessons (chapters) count:", len({r["lesson"] for r in rows}))
print("Non-empty video_url:", sum(1 for r in rows if (r["video_url"] or "").strip() not in ("", "null")))

# Quality checks
empty_q = sum(1 for r in rows if len((r["question_latex"] or "").strip()) < 15)
nta_noise = sum(
    1
    for r in rows
    if re.search(r"(Is Question Mandatory|Option Orientation|aglasem\.com|Possible Answers)", r["question_latex"] or "", re.I)
)
mcq_no_opts = 0
mcq_bad_ans = 0
mcq_opt_ids = 0
num_bad_ans = 0
num_has_opts = 0

for r in rows:
    qt = (r["question_type"] or "").strip().upper()
    ans = (r["correct_option"] or "").strip()
    opts_raw = (r["options_json"] or "").strip()
    if qt == "MCQ":
        if opts_raw in ("", "null", "{}"):
            mcq_no_opts += 1
        else:
            try:
                opts = json.loads(opts_raw)
                if any(re.match(r"^\d{7,12},", str(v).strip()) for v in opts.values()):
                    mcq_opt_ids += 1
            except Exception:
                mcq_no_opts += 1
        if ans.upper() not in {"A", "B", "C", "D"}:
            mcq_bad_ans += 1
    else:
        if opts_raw not in ("", "null", "{}"):
            num_has_opts += 1
        try:
            float(ans)
        except ValueError:
            num_bad_ans += 1

print("\n--- Quality Audit ---")
print(f"Empty/short question_latex (<15 chars): {empty_q}")
print(f"Contains NTA/aglasem noise: {nta_noise}")
print(f"MCQ missing/invalid options_json: {mcq_no_opts}")
print(f"MCQ with 7-12 digit NTA option IDs: {mcq_opt_ids}")
print(f"MCQ with non-A/B/C/D correct_option: {mcq_bad_ans}")
print(f"NUMERICAL with non-empty options_json: {num_has_opts}")
print(f"NUMERICAL with non-float correct_option: {num_bad_ans}")

print("\n--- Sample 3 rows ---")
for r in rows[:3]:
    print(
        r["lesson"], "|", r["topic"], "|", r["question_type"], "| ans=", r["correct_option"],
        "\n  Q:", r["question_latex"][:140],
        "\n  Opts:", (r["options_json"] or "")[:140],
    )
