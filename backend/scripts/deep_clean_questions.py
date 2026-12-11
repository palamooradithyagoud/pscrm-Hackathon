"""Deep-clean NTA metadata prefixes/suffixes, option IDs, and corrupted questions."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path

import psycopg
from dotenv import load_dotenv

PREFIX_RE = re.compile(
    r"^\s*"
    r"(?:(?:Yes|No)\s+)?"
    r"(?:Number\s*:\s*(?:Yes|No)\s*)?"
    r"(?:(?:Is\s+)?Question\s+Mandatory\s*:\s*(?:Yes|No)\s*)?"
    r"(?:Single\s+Line\s+Question\s+Option\s*:\s*(?:Yes|No)\s*)?"
    r"(?:Option\s+Orientation\s*:\s*(?:Vertical|Horizontal)\s*)?",
    re.IGNORECASE,
)

SUFFIX_RE = re.compile(
    r"\s*(?:Sub-Section\s+Number\s*:.*|Question\s+Shuffling\s+Allowed\s*:.*|Response\s+Type\s*:.*|aglasem\.com.*)$",
    re.IGNORECASE | re.DOTALL,
)

OPT_ID_RE = re.compile(r"^\d{7,12},\s*")


def clean_content(text: str) -> str:
    s = (text or "").strip()
    # Apply prefix strip up to 2 passes in case of repeated tokens
    for _ in range(2):
        s = PREFIX_RE.sub("", s).strip()
    s = SUFFIX_RE.sub("", s).strip()
    return s


def main() -> None:
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    conn = psycopg.connect(os.environ["DATABASE_URL"])

    rows = conn.execute(
        """
        SELECT id, question_type, content_latex, options_json, correct_answer, image_url
        FROM questions
        WHERE is_verified = TRUE
        """
    ).fetchall()

    cleaned_text_count = 0
    cleaned_opts_count = 0
    marked_unverified_empty = 0
    marked_unverified_opts = 0

    for qid, q_type, content, opts, correct_ans, image_url in rows:
        new_content = clean_content(content or "")
        content_changed = new_content != (content or "").strip()

        # Check if question has no real text and no image
        if not image_url and len(new_content) < 20:
            conn.execute(
                "UPDATE questions SET content_latex = %s, is_verified = FALSE WHERE id = %s",
                (new_content, qid),
            )
            marked_unverified_empty += 1
            continue

        # Clean options_json if present
        new_opts = opts
        opts_changed = False
        if q_type == "MCQ" and isinstance(opts, dict):
            # Check for aglasem.com watermark replacing an option
            if any("aglasem.com" in str(v).lower() for v in opts.values()):
                conn.execute(
                    "UPDATE questions SET content_latex = %s, is_verified = FALSE WHERE id = %s",
                    (new_content, qid),
                )
                marked_unverified_opts += 1
                continue

            cleaned_dict = {}
            for k, v in opts.items():
                val_str = str(v).strip()
                stripped_val = OPT_ID_RE.sub("", val_str).strip()
                if stripped_val != val_str:
                    opts_changed = True
                cleaned_dict[k] = stripped_val

            # Ensure all options are non-empty
            if any(not v for v in cleaned_dict.values()):
                conn.execute(
                    "UPDATE questions SET content_latex = %s, is_verified = FALSE WHERE id = %s",
                    (new_content, qid),
                )
                marked_unverified_opts += 1
                continue

            new_opts = cleaned_dict

        if content_changed or opts_changed:
            conn.execute(
                "UPDATE questions SET content_latex = %s, options_json = %s::jsonb WHERE id = %s",
                (
                    new_content,
                    json.dumps(new_opts, ensure_ascii=False) if new_opts is not None else None,
                    qid,
                ),
            )
            if content_changed:
                cleaned_text_count += 1
            if opts_changed:
                cleaned_opts_count += 1

    conn.commit()

    print(f"Cleaned NTA metadata from content_latex: {cleaned_text_count}")
    print(f"Stripped NTA option IDs from options_json: {cleaned_opts_count}")
    print(f"Marked unverified (empty/missing question text & no image): {marked_unverified_empty}")
    print(f"Marked unverified (corrupted/aglasem options): {marked_unverified_opts}")

    total_verified = conn.execute("SELECT COUNT(*) FROM questions WHERE is_verified = TRUE").fetchone()[0]
    by_subj = conn.execute(
        "SELECT subject, question_type, COUNT(*) FROM questions WHERE is_verified = TRUE GROUP BY subject, question_type ORDER BY subject, question_type"
    ).fetchall()
    print(f"\nRemaining verified questions: {total_verified}")
    for subj, qt, cnt in by_subj:
        print(f"  {subj} | {qt}: {cnt}")

    conn.close()


if __name__ == "__main__":
    main()
