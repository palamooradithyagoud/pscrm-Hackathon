"""Upstash Vector RAG indexing, semantic PYQ search, and Groq AI reasoning."""

from __future__ import annotations

import asyncio
import json
import re
from typing import Any, AsyncIterator
from uuid import UUID

from fastapi import HTTPException
from groq import Groq
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from upstash_vector import Index, Vector

from app.core.config import get_settings
from app.schemas.ai import ChatTurn, SimilarPyqItem, StudyNoteItem
from app.services.pdf_rag import NARAYANA_NAMESPACE

_THINK_BLOCK_RE = re.compile(r"<think>[\s\S]*?</think>\s*", re.IGNORECASE)
_NON_WORD_RE = re.compile(r"[^\w\s]+")
_PORTAL_URL_RE = re.compile(
    r"https?\s*[:#]?/?/?[^\s]*(?:tcsion|tesion)\.com\S*(?:\s+\d+/\d+)?\s*",
    re.IGNORECASE,
)
_PORTAL_HEADER_RE = re.compile(
    r"(?:Calculator\s*:\s*None\s*)?(?:Response\s*)?Time\s*:\s*N\.?A\.?\s*"
    r"(?:Think\s*Time\s*:\s*N\.?A\.?\s*)?"
    r"(?:Minimum\s*Instruction\s*Time\s*:\s*\d+\s*)+",
    re.IGNORECASE,
)
_DOLLAR_MATH_RE = re.compile(
    r"\$\$[\s\S]*?\$\$|\$[^$]+\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)"
)
_TREND_INTENT_RE = re.compile(
    r"\b(trend|trends|weightage|weigtage|chapter[\s-]*wise|lesson[\s-]*wise|"
    r"lessson[\s-]*wise|chapterwise|distribution|question\s+count|how\s+many\s+questions|"
    r"high\s+weightage|most\s+asked|year[\s-]*wise)\b",
    re.IGNORECASE,
)
_COMPARE_INTENT_RE = re.compile(
    r"\b(compare|comparision|comparison|vs|versus)\b",
    re.IGNORECASE,
)
_COMPARE_SCOPE_RE = re.compile(
    r"\b(2024|2025|2026|lesson|lessson|chapter|chapters|subject|chem\w*|phys\w*|math\w*|trend\w*|weightage)\b",
    re.IGNORECASE,
)
_TABLE_INTENT_RE = re.compile(
    r"\b(table|tabular|comparision|comparison|compare|matrix)\b",
    re.IGNORECASE,
)
_EXAMPLES_INTENT_RE = re.compile(
    r"\b(example|examples|sample\s+pyqs?|give\s+pyqs?|show\s+questions?)\b",
    re.IGNORECASE,
)

MIN_RAG_SCORE = 0.62

_SMALLTALK_WORDS = frozenset(
    {
        "hi",
        "hii",
        "hiii",
        "hey",
        "heyy",
        "hello",
        "helo",
        "hola",
        "namaste",
        "yo",
        "sup",
        "wassup",
        "how",
        "are",
        "r",
        "you",
        "u",
        "uh",
        "ya",
        "good",
        "morning",
        "afternoon",
        "evening",
        "night",
        "gn",
        "gm",
        "thanks",
        "thank",
        "thankyou",
        "ty",
        "thx",
        "ok",
        "okay",
        "okk",
        "k",
        "kk",
        "cool",
        "nice",
        "great",
        "awesome",
        "fine",
        "doing",
        "well",
        "im",
        "i",
        "am",
        "bye",
        "goodbye",
        "cya",
        "see",
        "later",
        "bro",
        "sis",
        "sir",
        "mam",
        "maam",
        "bhai",
        "dude",
        "mate",
        "friend",
        "pls",
        "please",
        "help",
        "what",
        "whats",
        "who",
        "name",
        "your",
        "ur",
    }
)


def is_conversational_query(text_input: str) -> bool:
    """Return True when the prompt is purely greeting/small-talk rather than a study query."""
    cleaned = _NON_WORD_RE.sub(" ", (text_input or "").lower()).strip()
    if not cleaned:
        return True
    tokens = cleaned.split()
    if len(tokens) > 8:
        return False
    # If every word is small-talk/greeting filler, skip vector retrieval.
    return all(tok in _SMALLTALK_WORDS for tok in tokens)


def _get_vector_index() -> Index:
    settings = get_settings()
    url = settings.UPSTASH_VECTOR_REST_URL.strip()
    token = settings.UPSTASH_VECTOR_REST_TOKEN.strip()
    if not url or not token:
        raise HTTPException(
            status_code=503,
            detail="UPSTASH_VECTOR_REST_URL and UPSTASH_VECTOR_REST_TOKEN must be configured in backend/.env.",
        )
    return Index(url=url, token=token)


def _get_groq_client() -> Groq:
    settings = get_settings()
    api_key = settings.GROQ_API_KEY.strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="GROQ_API_KEY must be configured in backend/.env.",
        )
    return Groq(api_key=api_key)


def sanitize_question_text(raw: str | None) -> str | None:
    """Strip portal/scraper headers and reject empty, URL-only, or badly garbled OCR PYQs."""
    if not raw:
        return None
    cleaned = _PORTAL_URL_RE.sub("", raw).strip()
    cleaned = _PORTAL_HEADER_RE.sub("", cleaned).strip()
    lowered = cleaned.lower()
    if (
        not cleaned
        or "tcsion.com" in lowered
        or "tesion.com" in lowered
        or "pdf-preview" in lowered
        or "minimum instruction time" in lowered
    ):
        return None
    if len(re.sub(r"[^A-Za-z0-9]", "", cleaned)) < 10:
        return None

    non_math = _DOLLAR_MATH_RE.sub(" ", cleaned)
    has_latex = "\\" in cleaned
    if not has_latex:
        if "——" in non_math and (non_math.count("|") >= 2 or non_math.count("[") >= 2 or non_math.count("}") >= 1):
            return None
        if non_math.count("[") >= 3 and non_math.count("|") >= 2:
            return None
        if "[bhoodpiemen" in lowered or (non_math.count("}") >= 2 and non_math.count("|") >= 2):
            return None
    return cleaned


def _infer_subject_from_prompt(prompt: str) -> str | None:
    low = (prompt or "").lower()
    if re.search(r"\b(chem\w*|organic|inorganic|electrochem\w*|kinetics)\b", low):
        return "Chemistry"
    if re.search(r"\b(phys\w*|mechanics|optics|electrostat\w*|magnet\w*)\b", low):
        return "Physics"
    if re.search(r"\b(math\w*|calcul\w*|integrat\w*|algebra|matrices|vector\w*)\b", low):
        return "Mathematics"
    return None


def _detect_trend_intent(prompt: str, fallback_subject: str | None) -> tuple[bool, str | None, bool, bool]:
    """Return (is_trend, target_subject, wants_table, wants_examples)."""
    text_val = (prompt or "").strip()
    is_trend = bool(_TREND_INTENT_RE.search(text_val)) or (
        bool(_COMPARE_INTENT_RE.search(text_val)) and bool(_COMPARE_SCOPE_RE.search(text_val))
    )
    if not is_trend:
        return False, fallback_subject, bool(_TABLE_INTENT_RE.search(text_val)), False

    target_subject = fallback_subject or _infer_subject_from_prompt(text_val)
    wants_table = bool(_TABLE_INTENT_RE.search(text_val))
    wants_examples = bool(_EXAMPLES_INTENT_RE.search(text_val))
    return True, target_subject, wants_table, wants_examples


def _clean_single_line(line: str, allow_tables: bool = False) -> str | None:
    """Normalize a single model output line; return None if separator noise should be skipped."""
    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", line)
    cleaned = re.sub(r"^#{1,6}\s+", "", cleaned)
    stripped = cleaned.strip()
    if not stripped:
        return ""
    is_table_sep = bool(re.match(r"^\|?[\s:|-]+\|[\s:|-]*$", stripped))
    if re.match(r"^[-*_]{3,}$", stripped):
        return None
    if is_table_sep:
        return stripped if allow_tables else None
    if stripped.startswith("|") or (" | " in stripped and stripped.endswith("|")):
        if allow_tables:
            return stripped
        cells = [c.strip() for c in stripped.strip("|").split("|") if c.strip()]
        return " — ".join(cells) if cells else None
    return cleaned


def _clean_llm_output(raw: str, allow_tables: bool = False) -> str:
    cleaned = _THINK_BLOCK_RE.sub("", raw or "").strip()
    out_lines: list[str] = []
    for line in cleaned.splitlines():
        normalized = _clean_single_line(line, allow_tables=allow_tables)
        if normalized is None:
            continue
        out_lines.append(normalized)
    result = "\n".join(out_lines)
    result = re.sub(r"\n{3,}", "\n\n", result)
    return result.strip()


def _row_to_vector_text(row: dict[str, Any], clean_content: str) -> str:
    parts = [
        f"Exam: {row.get('exam_code', 'JEE_MAIN')}",
        f"Subject: {row.get('subject', '')}",
        f"Chapter: {row.get('chapter', '')}",
        f"Topic: {row.get('topic', '')}",
    ]
    if row.get("year"):
        parts.append(f"Year: {row['year']}")
    if row.get("question_type"):
        parts.append(f"Type: {row['question_type']}")
    parts.append(f"Question: {clean_content[:2200]}")
    if row.get("options_json") and isinstance(row["options_json"], dict):
        opts = " | ".join(f"{k}: {v}" for k, v in row["options_json"].items())
        parts.append(f"Options: {opts[:600]}")
    return "\n".join(parts)


async def get_ai_status() -> dict[str, Any]:
    settings = get_settings()
    vector_ok = bool(settings.UPSTASH_VECTOR_REST_URL.strip() and settings.UPSTASH_VECTOR_REST_TOKEN.strip())
    groq_ok = bool(settings.GROQ_API_KEY.strip())
    vector_count = 0
    pyq_vector_count = 0
    study_material_vector_count = 0
    dimension = 0

    if vector_ok:
        try:
            index = _get_vector_index()
            info = await asyncio.to_thread(index.info)
            vector_count = int(getattr(info, "vector_count", 0) or 0)
            dimension = int(getattr(info, "dimension", 0) or 0)
            ns_map = getattr(info, "namespaces", None) or {}
            if ns_map:
                pyq_vector_count = int(getattr(ns_map.get(""), "vector_count", 0) or 0)
                study_material_vector_count = int(
                    getattr(ns_map.get(NARAYANA_NAMESPACE), "vector_count", 0) or 0
                )
            else:
                pyq_vector_count = vector_count
        except Exception:
            vector_count = 0

    return {
        "vector_configured": vector_ok,
        "groq_configured": groq_ok,
        "vector_count": vector_count,
        "pyq_vector_count": pyq_vector_count,
        "study_material_vector_count": study_material_vector_count,
        "dimension": dimension,
        "model": settings.GROQ_MODEL,
    }


async def sync_questions_to_upstash(
    db: AsyncSession,
    exam_code: str = "JEE_MAIN",
    batch_size: int = 100,
    limit: int | None = None,
) -> dict[str, Any]:
    """Index verified PYQ questions from Supabase into Upstash Vector using hosted embeddings."""
    index = _get_vector_index()
    exam_upper = exam_code.upper()
    limit_sql = "LIMIT :row_limit" if limit is not None else ""
    params: dict[str, Any] = {"exam": exam_upper}
    if limit is not None:
        params["row_limit"] = limit

    sql = text(
        f"""
        SELECT id, exam_code, subject, chapter, topic, year, shift,
               difficulty, question_type, content_latex, options_json
        FROM questions
        WHERE is_verified = TRUE
          AND (:exam = 'ALL' OR exam_code = :exam)
        ORDER BY year DESC NULLS LAST, subject ASC, chapter ASC, id ASC
        {limit_sql}
        """
    )
    rows = (await db.execute(sql, params)).mappings().all()

    clean_vectors: list[Vector] = []
    stale_ids: list[str] = []
    for row in rows:
        clean_content = sanitize_question_text(row["content_latex"])
        if clean_content is None:
            stale_ids.append(str(row["id"]))
            continue
        clean_vectors.append(
            Vector(
                id=str(row["id"]),
                data=_row_to_vector_text(dict(row), clean_content),
                metadata={
                    "exam_code": row["exam_code"],
                    "subject": row["subject"],
                    "chapter": row["chapter"],
                    "topic": row["topic"],
                    "year": int(row["year"]) if row["year"] is not None else 0,
                    "question_type": row["question_type"],
                },
            )
        )

    for start in range(0, len(stale_ids), batch_size):
        await asyncio.to_thread(index.delete, ids=stale_ids[start : start + batch_size])

    total_upserted = 0
    for start in range(0, len(clean_vectors), batch_size):
        chunk = clean_vectors[start : start + batch_size]
        await asyncio.to_thread(index.upsert, vectors=chunk)
        total_upserted += len(chunk)

    info = await asyncio.to_thread(index.info)
    return {
        "indexed_count": total_upserted,
        "skipped_corrupted_count": len(stale_ids),
        "total_vector_count": int(getattr(info, "vector_count", total_upserted) or total_upserted),
        "exam_code": exam_upper,
    }


async def semantic_search_pyqs(
    query: str,
    db: AsyncSession,
    subject: str | None = None,
    top_k: int = 6,
    exclude_question_id: UUID | None = None,
    min_score: float = 0.0,
) -> list[SimilarPyqItem]:
    """Query Upstash Vector semantically and hydrate full QuestionItem records from Supabase."""
    index = _get_vector_index()
    fetch_k = min(40, top_k * 3 + (10 if subject or exclude_question_id else 6))

    query_kwargs: dict[str, Any] = {
        "data": query.strip()[:1500],
        "top_k": fetch_k,
        "include_metadata": True,
    }
    if subject:
        query_kwargs["filter"] = f"subject = '{subject}'"

    matches = await asyncio.to_thread(index.query, **query_kwargs)
    if not matches and subject:
        query_kwargs.pop("filter", None)
        matches = await asyncio.to_thread(index.query, **query_kwargs)

    scored_ids: list[tuple[str, float]] = []
    exclude_str = str(exclude_question_id) if exclude_question_id else None
    for m in matches or []:
        mid = str(getattr(m, "id", ""))
        if not mid or mid == exclude_str:
            continue
        meta = getattr(m, "metadata", None) or {}
        if subject and meta.get("subject") and meta.get("subject") != subject:
            continue
        score = float(getattr(m, "score", 0.0) or 0.0)
        if score < min_score:
            continue
        scored_ids.append((mid, round(score, 4)))

    if not scored_ids:
        return []

    score_map = dict(scored_ids)
    id_list = [qid for qid, _ in scored_ids]
    sql = text(
        """
        SELECT
            id, exam_code, subject, chapter, topic, year, shift, difficulty,
            question_type, expected_time_seconds, marks_correct, marks_incorrect,
            content_latex, options_json, image_url, hint, repeat_frequency
        FROM questions
        WHERE id = ANY(:ids) AND is_verified = TRUE
        """
    )
    rows = (await db.execute(sql, {"ids": id_list})).mappings().all()
    row_by_id = {str(r["id"]): dict(r) for r in rows}

    results: list[SimilarPyqItem] = []
    for qid in id_list:
        row = row_by_id.get(qid)
        if not row:
            continue
        cleaned_text = sanitize_question_text(row.get("content_latex"))
        if cleaned_text is None:
            continue
        row["content_latex"] = cleaned_text
        results.append(
            SimilarPyqItem(
                **row,
                solution_latex=None,
                video_solution_url=None,
                correct_answer=None,
                mastery_score=None,
                last_is_correct=None,
                score=score_map.get(qid, 0.0),
            )
        )
        if len(results) >= top_k:
            break
    return results


async def semantic_search_notes(
    query: str,
    subject: str | None = None,
    top_k: int = 4,
    min_score: float = 0.0,
) -> list[StudyNoteItem]:
    """Query the Narayana MLM namespace in Upstash Vector for proofs, formulas, derivations, and reactions."""
    index = _get_vector_index()
    fetch_k = min(16, top_k + (4 if subject else 2))
    query_kwargs: dict[str, Any] = {
        "data": query.strip()[:1500],
        "top_k": fetch_k,
        "include_metadata": True,
        "include_data": True,
        "namespace": NARAYANA_NAMESPACE,
    }
    if subject:
        query_kwargs["filter"] = f"subject = '{subject}'"

    matches = await asyncio.to_thread(index.query, **query_kwargs)
    if not matches and subject:
        query_kwargs.pop("filter", None)
        matches = await asyncio.to_thread(index.query, **query_kwargs)

    items: list[StudyNoteItem] = []
    for m in matches or []:
        meta = getattr(m, "metadata", None) or {}
        if subject and meta.get("subject") and meta.get("subject") != subject:
            continue
        score = float(getattr(m, "score", 0.0) or 0.0)
        if score < min_score:
            continue
        raw_data = str(getattr(m, "data", "") or "")
        content = raw_data.split("\n\n", 1)[1].strip() if "\n\n" in raw_data else raw_data.strip()
        if not content:
            continue
        items.append(
            StudyNoteItem(
                id=str(getattr(m, "id", "")),
                subject=str(meta.get("subject") or subject or "General"),
                booklet=str(meta.get("booklet") or "Narayana MLM"),
                file_name=str(meta.get("file_name") or ""),
                page_start=int(meta.get("page_start") or 1),
                page_end=int(meta.get("page_end") or 1),
                section=str(meta.get("section") or ""),
                content=content,
                score=round(score, 4),
            )
        )
        if len(items) >= top_k:
            break
    return items


def _format_notes_context(notes: list[StudyNoteItem], max_chars_per_note: int = 500) -> str:
    if not notes:
        return "No study note excerpt retrieved."
    lines = []
    for idx, note in enumerate(notes, start=1):
        pg = f"p.{note.page_start}" if note.page_start == note.page_end else f"pp.{note.page_start}-{note.page_end}"
        sec = f" | {note.section}" if note.section else ""
        lines.append(
            f"[MLM {idx}] ({note.subject} · {note.booklet}, {pg}{sec}):\n"
            f"{note.content[:max_chars_per_note]}"
        )
    return "\n\n".join(lines)


async def _call_groq_chat(
    messages: list[dict[str, str]],
    max_tokens: int = 1600,
    reasoning_effort: str | None = "low",
    preferred_model: str | None = None,
    allow_tables: bool = False,
) -> tuple[str, str]:
    settings = get_settings()
    client = _get_groq_client()
    allowed_models = {settings.GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"}
    ordered: list[str] = []
    if preferred_model and preferred_model in allowed_models:
        ordered.append(preferred_model)
    ordered.extend([settings.GROQ_MODEL, "qwen/qwen3.8-27b", "openai/gpt-oss-20b"])
    candidates = list(dict.fromkeys(ordered))

    last_exc: Exception | None = None
    for model_name in candidates:
        if not model_name:
            continue
        try:
            create_kwargs: dict[str, Any] = {
                "model": model_name,
                "messages": messages,
                "temperature": 0.25,
                "max_completion_tokens": max_tokens,
            }
            if reasoning_effort and "gpt-oss" in model_name:
                create_kwargs["reasoning_effort"] = reasoning_effort

            completion = await asyncio.to_thread(
                client.chat.completions.create,
                **create_kwargs,
            )
            content = completion.choices[0].message.content or ""
            cleaned = _clean_llm_output(content, allow_tables=allow_tables)
            if not cleaned:
                last_exc = RuntimeError(f"Empty completion content from {model_name}")
                continue
            return cleaned, model_name
        except Exception as exc:
            last_exc = exc
            continue

    raise HTTPException(
        status_code=502,
        detail=f"Groq inference failed: {last_exc}",
    )


async def generate_question_explanation(
    question_id: UUID,
    mode: str,
    user_wrong_answer: str | None,
    db: AsyncSession,
) -> dict[str, Any]:
    sql = text(
        """
        SELECT id, exam_code, subject, chapter, topic, year, question_type,
               content_latex, options_json, correct_answer, solution_latex, hint
        FROM questions
        WHERE id = :qid
        """
    )
    q = (await db.execute(sql, {"qid": str(question_id)})).mappings().first()
    if q is None:
        raise HTTPException(status_code=404, detail="Question not found")

    query_seed = f"{q['subject']} {q['chapter']} {q['topic']} {q['content_latex'][:400]}"
    related, related_notes = await asyncio.gather(
        semantic_search_pyqs(
            query=query_seed,
            db=db,
            subject=q["subject"],
            top_k=3,
            exclude_question_id=question_id,
        ),
        semantic_search_notes(
            query=query_seed,
            subject=q["subject"],
            top_k=2,
        ),
    )

    notes_ref = _format_notes_context(related_notes, max_chars_per_note=420) if related_notes else ""
    options_block = ""
    if q["options_json"] and isinstance(q["options_json"], dict):
        options_block = "\n".join(f"{k}. {v}" for k, v in q["options_json"].items())

    if mode == "hint":
        system_prompt = (
            "You are RankUp AI, a concise JEE Main tutor. "
            "Give a clear 2-3 sentence conceptual hint to help the student solve the problem themselves. "
            "STRICT RULE: Do NOT reveal the final answer letter/number or compute the final answer. "
            "Write plain clean text without markdown asterisks or hash headings, using KaTeX math ($...$ inline, $$...$$ block)."
        )
        user_prompt = (
            f"Subject: {q['subject']} | Chapter: {q['chapter']} | Topic: {q['topic']}\n"
            f"Question:\n{q['content_latex']}\n\n"
            f"{f'Options:\n{options_block}\n\n' if options_block else ''}"
            f"{f'Reference Standard Results / Notes:\n{notes_ref}\n\n' if notes_ref else ''}"
            f"{f'Student wrongly selected: {user_wrong_answer}\n' if user_wrong_answer else ''}"
            "Give a helpful step-1 hint and mention the key formula or trap to watch out for, without spoiling the final answer."
        )
    else:
        system_prompt = (
            "You are RankUp AI, an expert JEE Main Physics, Chemistry, and Mathematics tutor. "
            "Write a clean, crisp, step-by-step solution matching the verified answer. "
            "Write plain numbered steps without markdown asterisks or hash headings, using KaTeX math ($...$ inline, $$...$$ block)."
        )
        existing_ref = f"\nReference Solution Notes:\n{q['solution_latex']}\n" if q["solution_latex"] else ""
        user_prompt = (
            f"Subject: {q['subject']} | Chapter: {q['chapter']} | Topic: {q['topic']}\n"
            f"Question:\n{q['content_latex']}\n\n"
            f"{f'Options:\n{options_block}\n\n' if options_block else ''}"
            f"Verified Correct Answer: {q['correct_answer']}\n"
            f"{existing_ref}"
            f"{f'\nRelevant Standard Formulas / Proofs:\n{notes_ref}\n' if notes_ref else ''}"
            "Provide the clear step-by-step derivation leading to the verified answer."
        )

    content_markdown, model_used = await _call_groq_chat(
        [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        max_tokens=1600 if mode == "hint" else 2200,
        reasoning_effort="low",
    )
    return {
        "question_id": question_id,
        "mode": mode,
        "content_markdown": content_markdown,
        "model_used": model_used,
        "related_pyqs": related,
        "related_notes": related_notes,
    }


async def _fetch_trend_summary(db: AsyncSession, subject: str | None) -> str:
    """Query exact verified JEE Main chapter-by-year PYQ counts from Supabase."""
    subject_clause = "AND subject = :subj" if subject else ""
    params: dict[str, Any] = {"subj": subject} if subject else {}
    sql = text(
        f"""
        SELECT subject, chapter, year, COUNT(*)::int AS cnt
        FROM questions
        WHERE is_verified = TRUE
          AND year IS NOT NULL
          {subject_clause}
          AND NOT (
            content_latex ILIKE '%tcsion.com%'
            OR content_latex ILIKE '%tesion.com%'
            OR content_latex ILIKE '%pdf-preview%'
          )
        GROUP BY subject, chapter, year
        ORDER BY subject ASC, chapter ASC, year DESC
        """
    )
    rows = (await db.execute(sql, params)).mappings().all()
    if not rows:
        return "No verified chapter counts available."

    year_totals: dict[int, int] = {}
    chapters: dict[tuple[str, str], dict[int, int]] = {}
    for row in rows:
        subj = str(row["subject"])
        chap = str(row["chapter"])
        yr = int(row["year"])
        cnt = int(row["cnt"])
        year_totals[yr] = year_totals.get(yr, 0) + cnt
        chapters.setdefault((subj, chap), {})[yr] = cnt

    sorted_years = sorted(year_totals.keys())
    totals_line = ", ".join(f"{yr}: {year_totals[yr]} Qs" for yr in sorted_years)

    sorted_chapters = sorted(
        chapters.items(),
        key=lambda item: (item[1].get(2026, 0) + item[1].get(2025, 0), sum(item[1].values())),
        reverse=True,
    )

    lines = [
        f"Verified JEE Main Database Scope: {subject or 'All Subjects'} ({totals_line})",
        "Chapter | 2024 Qs | 2025 Qs | 2026 Qs | 2025->2026 Change",
    ]
    for (subj, chap), counts in sorted_chapters[:60]:
        c24 = counts.get(2024, 0)
        c25 = counts.get(2025, 0)
        c26 = counts.get(2026, 0)
        diff = c26 - c25
        diff_str = f"+{diff}" if diff > 0 else str(diff)
        label = chap if subject else f"{subj} - {chap}"
        lines.append(f"{label} | {c24} | {c25} | {c26} | {diff_str}")
    return "\n".join(lines)


async def _prepare_rag_doubt_messages(
    prompt: str,
    subject: str | None,
    top_k: int,
    history: list[ChatTurn],
    db: AsyncSession,
    reasoning_effort: str = "low",
) -> tuple[list[dict[str, str]], list[SimilarPyqItem], list[StudyNoteItem], int, bool]:
    is_trend, trend_subject, wants_table, wants_examples = _detect_trend_intent(prompt, subject)

    if is_trend:
        trend_summary = await _fetch_trend_summary(db=db, subject=trend_subject)
        related: list[SimilarPyqItem] = []
        related_notes: list[StudyNoteItem] = []
        if wants_examples:
            related = await semantic_search_pyqs(
                query=prompt,
                db=db,
                subject=trend_subject,
                top_k=min(3, top_k),
                min_score=MIN_RAG_SCORE,
            )

        table_rule = (
            "Format the lesson-wise comparison as a clean Markdown table with header "
            "'| Chapter | 2025 Qs | 2026 Qs | Change |' (include 2024 Qs if asked), followed by concise key takeaways."
            if wants_table
            else "Present the lesson-wise trend cleanly in numbered points with concise bullet takeaways."
        )
        system_prompt = (
            "You are Rankiee, RankUp's JEE Main analytics assistant. "
            "Answer strictly and ONLY from the Verified JEE Main Database Counts provided below. "
            "STRICT RULES: Never invent CBSE board 2-mark or 3-mark splits, shifts, or fake counts. "
            "Start with a 1-sentence note showing the verified total questions per year in RankUp's bank "
            "(note that 2026 currently covers the verified 2026 shifts in the bank), then give the comparison. "
            f"{table_rule} "
            "Do not output markdown asterisks (**) or # headings."
        )
        messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for turn in history[-6:]:
            messages.append({"role": turn.role, "content": turn.content})
        messages.append(
            {
                "role": "user",
                "content": (
                    f"Verified Supabase JEE Main Chapter Counts:\n{trend_summary}\n\n"
                    f"Student Request:\n{prompt}"
                ),
            }
        )
        token_budget = 2600 if reasoning_effort == "high" else 2200
        return messages, related, related_notes, token_budget, wants_table

    if is_conversational_query(prompt):
        related = []
        related_notes = []
    else:
        related, related_notes = await asyncio.gather(
            semantic_search_pyqs(
                query=prompt,
                db=db,
                subject=subject,
                top_k=top_k,
                min_score=MIN_RAG_SCORE,
            ),
            semantic_search_notes(
                query=prompt,
                subject=subject,
                top_k=min(4, top_k),
                min_score=MIN_RAG_SCORE,
            ),
        )

    has_context = bool(related or related_notes)
    rag_context_lines = []
    for idx, item in enumerate(related, start=1):
        rag_context_lines.append(
            f"[PYQ {idx}] ({item.subject} > {item.chapter} > {item.topic}, {item.year or 'PYQ'}): "
            f"{item.content_latex[:360]}"
        )
    pyq_context = "\n".join(rag_context_lines) if rag_context_lines else "No direct PYQ match found."
    notes_context = _format_notes_context(related_notes, max_chars_per_note=550)

    if has_context:
        table_instruction = (
            "You may include a clean Markdown table ('| Col | Col |') only if helpful for comparison."
            if wants_table
            else "STRICT FORMATTING: Never output markdown pipe tables (| col |), --- divider lines, # headings, or ** asterisks."
        )
        system_prompt = (
            "You are Rankiee, RankUp's expert JEE & Class XII tutor powered by RankUp's verified PYQ bank "
            "and Narayana MLM booklets (proofs, standard results, derivations, named reactions, formulas). "
            "Explain concepts clearly and concisely using clean KaTeX LaTeX ($...$ inline, $$...$$ block). "
            f"{table_instruction} "
            "Use numbered steps (1., 2., 3.) and clean short bullets so everything aligns cleanly on mobile screens. "
            "Ground proofs/formulas in the retrieved Narayana MLM excerpts and explain relevant PYQs cleanly."
        )
        user_content = (
            f"Retrieved Narayana MLM Booklets / Proofs / Standard Results:\n{notes_context}\n\n"
            f"Retrieved JEE Main PYQ Context:\n{pyq_context}\n\n"
            f"Student Question:\n{prompt}"
        )
    else:
        system_prompt = (
            "You are Rankiee, RankUp's friendly JEE Physics, Chemistry, and Mathematics study assistant. "
            "Reply briefly, warmly, and naturally. Do not mention unrelated exam topics unless the user asks, "
            "and invite them to ask a Maths, Physics, or Chemistry concept, formula, or PYQ whenever ready. "
            "Write plain clean text without markdown asterisks or # headings."
        )
        user_content = prompt

    messages = [{"role": "system", "content": system_prompt}]
    for turn in history[-6:]:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": user_content})

    token_budget = 2800 if reasoning_effort == "high" else (2400 if reasoning_effort == "medium" else 2000)
    return messages, related, related_notes, token_budget, wants_table


async def answer_doubt_with_rag(
    prompt: str,
    subject: str | None,
    top_k: int,
    history: list[ChatTurn],
    db: AsyncSession,
    preferred_model: str | None = None,
    reasoning_effort: str = "low",
) -> dict[str, Any]:
    messages, related, related_notes, token_budget, allow_tables = await _prepare_rag_doubt_messages(
        prompt=prompt,
        subject=subject,
        top_k=top_k,
        history=history,
        db=db,
        reasoning_effort=reasoning_effort,
    )
    answer_markdown, model_used = await _call_groq_chat(
        messages,
        max_tokens=token_budget,
        reasoning_effort=reasoning_effort,
        preferred_model=preferred_model,
        allow_tables=allow_tables,
    )
    return {
        "answer_markdown": answer_markdown,
        "model_used": model_used,
        "related_pyqs": related,
        "related_notes": related_notes,
    }


def _sse_frame(event_name: str, payload: dict[str, Any]) -> str:
    return f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"


def _has_open_math_block(lines: list[str]) -> bool:
    joined = "\n".join(lines)
    if joined.count("$$") % 2 == 1:
        return True
    return joined.count("\\[") > joined.count("\\]")


async def stream_doubt_with_rag(
    prompt: str,
    subject: str | None,
    top_k: int,
    history: list[ChatTurn],
    db: AsyncSession,
    preferred_model: str | None = None,
    reasoning_effort: str = "low",
) -> AsyncIterator[str]:
    """Stream Rankiee RAG answers line-by-line as SSE events."""
    messages, related, related_notes, token_budget, allow_tables = await _prepare_rag_doubt_messages(
        prompt=prompt,
        subject=subject,
        top_k=top_k,
        history=history,
        db=db,
        reasoning_effort=reasoning_effort,
    )

    yield _sse_frame(
        "sources",
        {
            "related_pyqs": [item.model_dump(mode="json") for item in related],
            "related_notes": [note.model_dump(mode="json") for note in related_notes],
        },
    )

    settings = get_settings()
    client = _get_groq_client()
    allowed_models = {settings.GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"}
    ordered: list[str] = []
    if preferred_model and preferred_model in allowed_models:
        ordered.append(preferred_model)
    ordered.extend([settings.GROQ_MODEL, "qwen/qwen3.8-27b", "openai/gpt-oss-20b"])
    candidates = list(dict.fromkeys(ordered))

    loop = asyncio.get_running_loop()
    queue: asyncio.Queue[tuple[str, Any]] = asyncio.Queue()

    def push_event(kind: str, data: Any) -> None:
        loop.call_soon_threadsafe(queue.put_nowait, (kind, data))

    def worker() -> None:
        last_exc: Exception | None = None
        for model_name in candidates:
            if not model_name:
                continue
            emitted_any = False
            try:
                create_kwargs: dict[str, Any] = {
                    "model": model_name,
                    "messages": messages,
                    "temperature": 0.25,
                    "max_completion_tokens": token_budget,
                    "stream": True,
                }
                if reasoning_effort and "gpt-oss" in model_name:
                    create_kwargs["reasoning_effort"] = reasoning_effort

                stream = client.chat.completions.create(**create_kwargs)
                raw_buf = ""
                in_think = False
                pending_block: list[str] = []
                last_blank = True

                def flush_block(lines: list[str]) -> None:
                    nonlocal emitted_any, last_blank
                    cleaned_lines: list[str] = []
                    for ln in lines:
                        c = _clean_single_line(ln, allow_tables=allow_tables)
                        if c is not None:
                            cleaned_lines.append(c)
                    text_block = "\n".join(cleaned_lines)
                    if not text_block.strip():
                        if not last_blank and emitted_any:
                            push_event("line", {"line": ""})
                            last_blank = True
                        return
                    emitted_any = True
                    last_blank = False
                    push_event("line", {"line": text_block})

                def consume_complete_line(raw_line: str) -> None:
                    pending_block.append(raw_line)
                    if not _has_open_math_block(pending_block):
                        flush_block(pending_block)
                        pending_block.clear()

                for chunk in stream:
                    delta = chunk.choices[0].delta if chunk.choices else None
                    token = delta.content if delta and delta.content else ""
                    if not token:
                        continue
                    raw_buf += token

                    if "<think>" in raw_buf.lower():
                        in_think = True
                    if in_think:
                        end_idx = raw_buf.lower().find("</think>")
                        if end_idx == -1:
                            continue
                        raw_buf = raw_buf[end_idx + len("</think>") :].lstrip()
                        in_think = False

                    while "\n" in raw_buf:
                        raw_line, raw_buf = raw_buf.split("\n", 1)
                        consume_complete_line(raw_line)

                if raw_buf and not in_think:
                    consume_complete_line(raw_buf)
                if pending_block:
                    flush_block(pending_block)
                    pending_block.clear()

                if emitted_any:
                    push_event("done", {"model_used": model_name})
                    return
                last_exc = RuntimeError(f"Empty stream content from {model_name}")
            except Exception as exc:
                last_exc = exc
                if emitted_any:
                    push_event("error", {"detail": f"Stream interrupted: {exc}"})
                    return

        push_event("error", {"detail": f"Groq inference failed: {last_exc}"})

    worker_task = asyncio.create_task(asyncio.to_thread(worker))
    try:
        while True:
            kind, data = await queue.get()
            if kind == "line":
                yield _sse_frame("line", data)
            elif kind == "done":
                yield _sse_frame("done", data)
                break
            elif kind == "error":
                yield _sse_frame("error", data)
                break
    finally:
        if not worker_task.done():
            await worker_task
