"""Deep audit of all verified questions for NTA metadata noise, missing question text, and option IDs."""

import os
import re
from pathlib import Path
import psycopg
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
conn = psycopg.connect(os.environ["DATABASE_URL"])

rows = conn.execute(
    "SELECT id, subject, question_type, content_latex, options_json, image_url IS NOT NULL FROM questions WHERE is_verified = TRUE"
).fetchall()

nta_meta_count = 0
short_no_img = []
opt_id_count = 0
aglasem_opt_count = 0

NTA_PAT = re.compile(
    r"(Is\s+Question\s+Mandatory|Option\s+Orientation|Single\s+Line\s+Question|Question\s+Shuffling\s+Allowed|Sub-Section\s+Number|Is\s+Section\s+Default|Question\s+Id\s*:|Display\s+Question\s+Number)",
    re.IGNORECASE,
)
OPT_ID_PAT = re.compile(r"^\d{7,12},\s*")

for qid, subj, qt, content, opts, has_img in rows:
    txt = (content or "").strip()
    if NTA_PAT.search(txt):
        nta_meta_count += 1
    if not has_img and len(txt) < 25:
        short_no_img.append((qid, subj, txt))
    if isinstance(opts, dict):
        if any(OPT_ID_PAT.match(str(v).strip()) for v in opts.values()):
            opt_id_count += 1
        if any("aglasem.com" in str(v).lower() for v in opts.values()):
            aglasem_opt_count += 1

print(f"Total verified: {len(rows)}")
print(f"Contains NTA metadata in content_latex: {nta_meta_count}")
print(f"Short (<25 chars) & no image: {len(short_no_img)}")
for s in short_no_img[:10]:
    print("  short:", s)
print(f"Options with 7-12 digit NTA ID prefix: {opt_id_count}")
print(f"Options containing aglasem.com: {aglasem_opt_count}")

print("\n--- Sample NTA metadata content ---")
for r in conn.execute(
    "SELECT id, LEFT(content_latex, 200), RIGHT(content_latex, 160) FROM questions WHERE is_verified = TRUE AND (content_latex ILIKE '%Is Question Mandatory%' OR content_latex ILIKE '%Option Orientation%') LIMIT 5"
).fetchall():
    print(r[0], "\n  HEAD:", repr(r[1]), "\n  TAIL:", repr(r[2]))

print("\n--- Sample aglasem options ---")
for r in conn.execute(
    "SELECT id, options_json FROM questions WHERE is_verified = TRUE AND options_json::text ILIKE '%aglasem.com%' LIMIT 5"
).fetchall():
    print(r[0], r[1])

conn.close()
