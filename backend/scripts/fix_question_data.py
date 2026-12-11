"""Clean and normalize question_type, options_json, correct_answer, and content_latex across all subjects."""

from __future__ import annotations

import os
import re
from pathlib import Path

import psycopg
from dotenv import load_dotenv

NTA_NOISE_RE = re.compile(
    r"\s*Response\s*Type\s*:\s*Numeric\s*Evaluation.*$",
    re.IGNORECASE | re.DOTALL,
)
AGLASEM_NOISE_RE = re.compile(
    r"\s*aglasem\.com.*$",
    re.IGNORECASE | re.DOTALL,
)
POSSIBLE_ANS_NUM_RE = re.compile(
    r"Possible\s*Answers\s*:\s*([+-]?\d+(?:\.\d+)?)",
    re.IGNORECASE,
)


def strip_nta_noise(text: str) -> str:
    cleaned = NTA_NOISE_RE.sub("", text)
    cleaned = AGLASEM_NOISE_RE.sub("", cleaned)
    return cleaned.strip()


def main() -> None:
    load_dotenv(Path(__file__).resolve().parent.parent / ".env")
    conn = psycopg.connect(os.environ["DATABASE_URL"])

    # 1. Fix MCQ rows that actually have "Possible Answers : <num>" in content_latex
    mislabeled_rows = conn.execute(
        """
        SELECT id, content_latex, solution_latex
        FROM questions
        WHERE question_type = 'MCQ'
          AND (options_json IS NULL OR options_json = '{}'::jsonb)
          AND content_latex ILIKE '%Possible Answers%'
        """
    ).fetchall()

    converted_to_num = 0
    unverified_pa = 0
    for qid, content, _sol in mislabeled_rows:
        m = POSSIBLE_ANS_NUM_RE.search(content or "")
        cleaned_content = strip_nta_noise(content or "")
        if m:
            num_ans = m.group(1)
            conn.execute(
                """
                UPDATE questions
                SET question_type = 'NUMERICAL',
                    options_json = NULL,
                    correct_answer = %s,
                    content_latex = %s,
                    is_verified = TRUE
                WHERE id = %s
                """,
                (num_ans, cleaned_content, qid),
            )
            converted_to_num += 1
        else:
            conn.execute(
                "UPDATE questions SET is_verified = FALSE, content_latex = %s WHERE id = %s",
                (cleaned_content, qid),
            )
            unverified_pa += 1

    # 2. Strip NTA/aglasem noise from all remaining NUMERICAL questions
    noisy_rows = conn.execute(
        """
        SELECT id, content_latex
        FROM questions
        WHERE content_latex ILIKE '%Response Type : Numeric Evaluation%'
           OR content_latex ILIKE '%aglasem.com%'
        """
    ).fetchall()
    stripped_count = 0
    for qid, content in noisy_rows:
        cleaned = strip_nta_noise(content or "")
        if cleaned != (content or ""):
            conn.execute(
                "UPDATE questions SET content_latex = %s WHERE id = %s",
                (cleaned, qid),
            )
            stripped_count += 1

    # 3. Ensure NUMERICAL questions never carry noisy options_json
    conn.execute("UPDATE questions SET options_json = NULL WHERE question_type = 'NUMERICAL' AND options_json IS NOT NULL")

    # 4. Mark incomplete MCQs (no options_json AND no image_url) and non-A/B/C/D MCQ answers as unverified
    res_incomplete = conn.execute(
        """
        UPDATE questions
        SET is_verified = FALSE
        WHERE question_type = 'MCQ'
          AND (options_json IS NULL OR options_json = '{}'::jsonb)
          AND image_url IS NULL
        """
    )
    res_bad_mcq = conn.execute(
        """
        UPDATE questions
        SET is_verified = FALSE
        WHERE question_type = 'MCQ'
          AND UPPER(TRIM(correct_answer)) NOT IN ('A', 'B', 'C', 'D')
        """
    )

    conn.commit()

    print(f"Converted MCQ->NUMERICAL with extracted answer: {converted_to_num}")
    print(f"Marked unverified (Possible Answers without numeric): {unverified_pa}")
    print(f"Stripped NTA/aglasem metadata noise from content_latex: {stripped_count}")
    print(f"Marked unverified (MCQ without options & without image): {res_incomplete.rowcount}")
    print(f"Marked unverified (MCQ with non-A/B/C/D answer): {res_bad_mcq.rowcount}")

    # Final verification audit
    checks = [
        ("Verified total", "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE"),
        ("Verified MCQ", "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ'"),
        ("Verified NUMERICAL", "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL'"),
        (
            "Bad NUMERICAL (A/B/C/D answer)",
            "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL' AND UPPER(TRIM(correct_answer)) IN ('A','B','C','D')",
        ),
        (
            "Bad NUMERICAL (has options_json)",
            "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'NUMERICAL' AND options_json IS NOT NULL",
        ),
        (
            "Bad MCQ (no options & no image)",
            "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND (options_json IS NULL OR options_json = '{}'::jsonb) AND image_url IS NULL",
        ),
        (
            "Bad MCQ (non-A/B/C/D answer)",
            "SELECT COUNT(*) FROM questions WHERE is_verified = TRUE AND question_type = 'MCQ' AND UPPER(TRIM(correct_answer)) NOT IN ('A','B','C','D')",
        ),
    ]
    print("\n--- Post-Fix Audit ---")
    for label, sql in checks:
        print(f"{label}: {conn.execute(sql).fetchone()[0]}")

    conn.close()


if __name__ == "__main__":
    main()
