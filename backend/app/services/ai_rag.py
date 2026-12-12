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
from app.schemas.ai import (
    ChatTurn,
    MentorResponsePayload,
    SimilarPyqItem,
    StudyNoteItem,
    VisualBlock,
)
from app.services.gemini_visuals import generate_cached_gemini_svg
from app.services.mentor_media import format_registry_prompt_catalog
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
    return Groq(api_key=api_key, timeout=28.0, max_retries=1)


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
    if re.search(
        r"\b(chem\w*|organic|inorganic|electrochem\w*|kinetics|orbital|galvanic|kmno4|pyrolusite|hybridization|equilibrium|sn1|sn2|alcohol|aldehyde)\b",
        low,
    ):
        return "Chemistry"
    if re.search(
        r"\b(phys\w*|mechanics|optics|lens|mirror|electrostat\w*|magnet\w*|projectile|kinematics|newton|dimensional|shm|phasor|wave|photoelectric|incline|friction|torque|gravity|carnot|thermo\w*|wheatstone|circuit|rotational|angular|inertia)\b",
        low,
    ):
        return "Physics"
    if re.search(
        r"\b(math\w*|calcul\w*|integrat\w*|integral|derivative|differenti\w*|parabola|algebra|matrices|matrix|determinant|probability|vector\w*|king property)\b",
        low,
    ):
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
        fname = note.file_name or note.booklet or "Narayana MLM PDF"
        sec = f" | {note.section}" if note.section else ""
        lines.append(
            f"[MLM {idx}] file_name=\"{fname}\" | page=\"{pg}\" | subject={note.subject}{sec} (score={note.score:.2f}):\n"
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
    is_trend, _, _, _ = _detect_trend_intent(prompt, subject)
    if _should_use_mentor_blocks(prompt, is_trend=is_trend, subject=subject):
        payload, model_used, related, related_notes = await generate_mentor_blocks(
            prompt=prompt,
            subject=subject,
            top_k=top_k,
            history=history,
            db=db,
            preferred_model=preferred_model,
            reasoning_effort=reasoning_effort,
        )
        # Resolve any gemini_dynamic visuals in parallel before returning synchronous JSON
        resolved_blocks = list(payload.blocks)
        dyn_indices = [
            i
            for i, b in enumerate(resolved_blocks)
            if b.type == "visual" and b.mode == "gemini_dynamic" and not b.svg_markup
        ]
        if dyn_indices:
            resolved_vis = await asyncio.gather(
                *[_resolve_single_dynamic_visual(prompt, resolved_blocks[i]) for i in dyn_indices]
            )
            for idx, v in zip(dyn_indices, resolved_vis):
                resolved_blocks[idx] = v
            payload = payload.model_copy(update={"blocks": resolved_blocks})

        return {
            "answer_markdown": _mentor_payload_to_markdown(payload),
            "model_used": model_used,
            "related_pyqs": related,
            "related_notes": related_notes,
            "mentor_blocks": payload.blocks,
        }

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
        "mentor_blocks": [],
    }


def _sse_frame(event_name: str, payload: dict[str, Any]) -> str:
    return f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"


_SHORT_OVERRIDE_RE = re.compile(
    r"\b(in\s+\d+\s+short\s+lines|one\s+line\s+answer|only\s+final\s+answer)\b",
    re.IGNORECASE,
)
_OFFTOPIC_CHAT_RE = re.compile(
    r"\b(cricket|joke|funny|story|movie|song|poem|recipe|weather|football|gossip)\b",
    re.IGNORECASE,
)


def _should_use_mentor_blocks(prompt: str, *, is_trend: bool, subject: str | None = None) -> bool:
    if is_trend or is_conversational_query(prompt):
        return False
    if _SHORT_OVERRIDE_RE.search(prompt):
        return False
    if _OFFTOPIC_CHAT_RE.search(prompt) and not subject and not _infer_subject_from_prompt(prompt):
        return False
    return len(prompt.strip()) >= 4


def _mentor_payload_to_markdown(payload: MentorResponsePayload) -> str:
    parts: list[str] = []
    for block in payload.blocks:
        if block.type == "explanation":
            parts.append(f"{block.title}\n{block.content}")
        elif block.type == "equation":
            parts.append(f"{block.label}: $${block.latex.strip('$')}$$")
        elif block.type == "insight":
            parts.append(f"{block.title}: {block.jee_weightage} | Trap: {block.common_trap}")
        elif block.type == "visual":
            parts.append(f"[{block.visual_kind.upper()}] {block.caption}")
        elif block.type == "worked_example":
            parts.append(f"Worked Example - {block.title}: {block.final_answer}")
        elif block.type == "quiz":
            parts.append(f"{block.title} ({len(block.questions)} MCQs)")
    return "\n\n".join(parts)


async def _fetch_topic_weightage_insight(
    db: AsyncSession,
    related_pyqs: list[SimilarPyqItem],
    inferred_subject: str | None,
) -> str:
    """Fetch verified JEE Main question distribution for matched chapters from Supabase SQL."""
    chapters = list(dict.fromkeys((p.subject, p.chapter) for p in related_pyqs if p.subject and p.chapter))[:3]
    if not chapters and not inferred_subject:
        return "No chapter match in verified SQL bank yet."

    try:
        if chapters:
            chap_names = [c[1] for c in chapters]
            sql = text(
                """
                SELECT subject, chapter, year, COUNT(*)::int AS cnt
                FROM questions
                WHERE is_verified = TRUE
                  AND year IS NOT NULL
                  AND chapter = ANY(:chaps)
                GROUP BY subject, chapter, year
                ORDER BY subject, chapter, year
                """
            )
            rows = (await db.execute(sql, {"chaps": chap_names})).mappings().all()
        else:
            sql = text(
                """
                SELECT subject, chapter, year, COUNT(*)::int AS cnt
                FROM questions
                WHERE is_verified = TRUE
                  AND year >= 2024
                  AND subject = :subj
                GROUP BY subject, chapter, year
                ORDER BY cnt DESC
                LIMIT 12
                """
            )
            rows = (await db.execute(sql, {"subj": inferred_subject})).mappings().all()
    except Exception:
        return "Verified SQL weightage lookup unavailable."

    if not rows:
        return "No historical JEE Main question counts found for this narrow subtopic."

    by_chap: dict[str, dict[int, int]] = {}
    for r in rows:
        lbl = f"{r['subject']} > {r['chapter']}"
        by_chap.setdefault(lbl, {})[int(r["year"])] = int(r["cnt"])

    lines: list[str] = []
    for lbl, yr_map in list(by_chap.items())[:4]:
        total = sum(yr_map.values())
        breakdown = ", ".join(f"{y}: {yr_map[y]} Qs" for y in sorted(yr_map))
        lines.append(f"- {lbl}: {total} verified JEE Main Qs ({breakdown})")
    return "\n".join(lines)


async def _resolve_single_dynamic_visual(prompt: str, vis: VisualBlock) -> VisualBlock:
    if vis.mode != "gemini_dynamic" or vis.svg_markup:
        return vis
    svg = await generate_cached_gemini_svg(prompt, vis.model_dump())
    if svg:
        return vis.model_copy(update={"svg_markup": svg, "status": "ready", "visual_source": "gemini"})
    return vis.model_copy(update={"status": "fallback"})


def _strip_markdown_bold(text: str) -> str:
    cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", text or "")
    cleaned = re.sub(r"(?m)^#{1,6}\s+", "", cleaned)
    return cleaned.strip()


def _polish_mentor_blocks(payload: MentorResponsePayload) -> MentorResponsePayload:
    polished = []
    for block in payload.blocks:
        if block.type == "explanation":
            polished.append(
                block.model_copy(
                    update={
                        "title": _strip_markdown_bold(block.title),
                        "content": _strip_markdown_bold(block.content),
                    }
                )
            )
        elif block.type == "insight":
            polished.append(
                block.model_copy(
                    update={
                        "title": _strip_markdown_bold(block.title),
                        "jee_weightage": _strip_markdown_bold(block.jee_weightage),
                        "common_trap": _strip_markdown_bold(block.common_trap),
                        "key_takeaways": [_strip_markdown_bold(t) for t in block.key_takeaways],
                    }
                )
            )
        elif block.type == "worked_example":
            polished.append(
                block.model_copy(
                    update={
                        "title": _strip_markdown_bold(block.title),
                        "problem": _strip_markdown_bold(block.problem),
                        "steps": [_strip_markdown_bold(s) for s in block.steps],
                        "final_answer": _strip_markdown_bold(block.final_answer),
                    }
                )
            )
        elif block.type == "quiz":
            qs = [
                q.model_copy(
                    update={
                        "prompt": _strip_markdown_bold(q.prompt),
                        "options": [_strip_markdown_bold(o) for o in q.options],
                        "explanation": _strip_markdown_bold(q.explanation),
                    }
                )
                for q in block.questions
            ]
            polished.append(block.model_copy(update={"questions": qs}))
        else:
            polished.append(block)
    return payload.model_copy(update={"blocks": polished})


def _assign_visual_ids(payload: MentorResponsePayload) -> MentorResponsePayload:
    updated_blocks = []
    v_idx = 0
    for block in payload.blocks:
        if block.type == "visual":
            vid = block.visual_id or f"vis_{v_idx}"
            v_idx += 1
            updated_blocks.append(block.model_copy(update={"visual_id": vid}))
        else:
            updated_blocks.append(block)
    return payload.model_copy(update={"blocks": updated_blocks})


def _strip_json_fences(raw: str) -> str:
    cleaned = _THINK_BLOCK_RE.sub("", raw or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


def _sanitize_mentor_citations(
    payload: MentorResponsePayload,
    related_notes: list[StudyNoteItem],
) -> MentorResponsePayload:
    valid_notes = [n for n in related_notes if n.file_name]
    valid_by_name = {n.file_name.lower(): n for n in valid_notes}

    for block in payload.blocks:
        if block.type != "explanation":
            continue
        checked = []
        for cit in block.citations:
            matched = valid_by_name.get(cit.file_name.strip().lower())
            if matched is None:
                for fname_lower, note in valid_by_name.items():
                    if cit.file_name.strip().lower() in fname_lower or fname_lower in cit.file_name.strip().lower():
                        matched = note
                        break
            if matched is not None:
                pg = (
                    f"p.{matched.page_start}"
                    if matched.page_start == matched.page_end
                    else f"pp.{matched.page_start}-{matched.page_end}"
                )
                checked.append(
                    cit.model_copy(
                        update={
                            "file_name": matched.file_name,
                            "page_label": pg if not cit.page_label.strip() else cit.page_label.strip(),
                        }
                    )
                )
        if not checked and valid_notes:
            top_note = valid_notes[0]
            pg = (
                f"p.{top_note.page_start}"
                if top_note.page_start == top_note.page_end
                else f"pp.{top_note.page_start}-{top_note.page_end}"
            )
            checked.append(
                {
                    "file_name": top_note.file_name,
                    "page_label": pg,
                    "coverage_note": f"Retrieved reference excerpt ({top_note.subject} · {top_note.section or top_note.booklet}); remaining topic explanation draws on standard JEE Main syllabus.",
                }
            )
            block.citations = block.model_validate(
                {**block.model_dump(), "citations": checked}
            ).citations
        else:
            block.citations = checked
    return payload


def _ensure_topic_visuals(prompt: str, payload: MentorResponsePayload) -> MentorResponsePayload:
    """Guarantee required dual visuals (trajectory diagram + horizontal/vertical animation) when topic demands them."""
    low = (prompt or "").lower()
    if "projectile" not in low:
        return payload

    visuals = [b for b in payload.blocks if b.type == "visual"]
    has_diagram = any(v.visual_kind in {"diagram", "comparison"} for v in visuals)
    has_animation = any(v.visual_kind == "animation" for v in visuals)

    blocks = list(payload.blocks)
    if not has_diagram:
        diag = VisualBlock.model_validate(
            {
                "type": "visual",
                "mode": "renderer",
                "visual_kind": "diagram",
                "renderer": "projectile_trajectory",
                "params": {"angle_deg": 45.0, "speed_mps": 28.0, "gravity": 9.8},
                "caption": "Notice how initial speed u resolves into horizontal u cos(theta) and vertical u sin(theta), while v_y = 0 at the peak H_max.",
                "alt_text": "Labeled parabolic projectile trajectory showing u, theta, maximum height H_max, and horizontal range R.",
            }
        )
        insert_at = next((i + 1 for i, b in enumerate(blocks) if b.type == "explanation"), 0)
        blocks.insert(insert_at, diag)

    if not has_animation:
        anim = VisualBlock.model_validate(
            {
                "type": "visual",
                "mode": "renderer",
                "visual_kind": "animation",
                "renderer": "projectile_motion_anim",
                "params": {"angle_deg": 45.0, "speed_mps": 28.0, "gravity": 9.8},
                "caption": "Watch the horizontal x-shadow move at steady velocity u_x while the vertical y-shadow slows rising and speeds falling under gravity g.",
                "alt_text": "Animation showing projectile parabolic path together with simultaneous horizontal x(t) and vertical y(t) projections.",
            }
        )
        insert_at = next(
            (i + 1 for i, b in enumerate(blocks) if b.type == "equation"),
            next((i + 1 for i, b in enumerate(blocks) if b.type == "visual"), 1),
        )
        blocks.insert(min(insert_at, len(blocks)), anim)

    return payload.model_copy(update={"blocks": blocks})


async def generate_mentor_blocks(
    prompt: str,
    subject: str | None,
    top_k: int,
    history: list[ChatTurn],
    db: AsyncSession,
    preferred_model: str | None = None,
    reasoning_effort: str = "low",
) -> tuple[MentorResponsePayload, str, list[SimilarPyqItem], list[StudyNoteItem]]:
    inferred_subject = subject or _infer_subject_from_prompt(prompt)
    related, related_notes = await asyncio.gather(
        semantic_search_pyqs(
            query=prompt,
            db=db,
            subject=inferred_subject,
            top_k=top_k,
            min_score=MIN_RAG_SCORE,
        ),
        semantic_search_notes(
            query=prompt,
            subject=inferred_subject,
            top_k=min(3, top_k),
            min_score=MIN_RAG_SCORE,
        ),
    )
    weightage_context = await _fetch_topic_weightage_insight(db, related, inferred_subject)

    pyq_lines = [
        f"[PYQ {idx}] ({item.subject} > {item.chapter} > {item.topic}, {item.year or 'PYQ'}): {item.content_latex[:200]}"
        for idx, item in enumerate(related, start=1)
    ]
    pyq_context = "\n".join(pyq_lines) if pyq_lines else "No direct PYQ matched this query."
    notes_context = _format_notes_context(related_notes, max_chars_per_note=260)

    registry_catalog = format_registry_prompt_catalog()
    system_prompt = f"""You are Rankiee, RankUp's expert JEE Main Physics, Chemistry, and Mathematics faculty tutor combining retrieved Upstash Vector PYQs/study excerpts, live Supabase SQL exam stats, and complete curriculum mastery.
Return STRICT VALID JSON matching this structure:
{{
  "blocks": [
    {{
      "type": "explanation",
      "title": "1. Intuition & Core Concept",
      "content": "Write 2-3 sentences of crisp physical/mathematical intuition, followed by thorough numbered conceptual steps using KaTeX math ($...$). Teach in complete depth from AI curriculum knowledge enriched with retrieved facts — NEVER write a brief 2-sentence summary!",
      "citations": []
    }},
    {{
      "type": "visual",
      "mode": "renderer" | "asset" | "gemini_dynamic",
      "visual_kind": "diagram" | "animation" | "comparison",
      "asset_id": "ONLY when mode=='asset'",
      "renderer": "ONLY when mode=='renderer'",
      "params": {{}},
      "prompt_hint": "ONLY when mode=='gemini_dynamic': concise diagram/animation description for Gemini SVG",
      "caption": "Tell the student exactly what to observe in this visual",
      "alt_text": "Accessible text description"
    }},
    {{
      "type": "explanation",
      "title": "2. Step-by-Step Derivation & Analysis",
      "content": "Walk step-by-step through how the governing laws/equations emerge cleanly (1., 2., 3.) using KaTeX ($...$). Include physical reasoning at key points.",
      "citations": []
    }},
    {{
      "type": "equation",
      "label": "Equation name",
      "latex": "LaTeX formula without outer $$",
      "symbols": [{{"symbol": "u", "meaning": "Initial speed", "unit": "m/s"}}]
    }},
    {{
      "type": "explanation",
      "title": "3. Key JEE Cases, Ratios & Shortcuts",
      "content": "Explain essential JEE Main special cases, edge conditions, symmetry/ratio shortcuts, and variations tested in exams using numbered bullets.",
      "citations": []
    }},
    {{
      "type": "insight",
      "title": "JEE Main Pattern & Strategy",
      "jee_weightage": "Quote exact verified counts from Verified JEE Main SQL Weightage Stats ONLY (never invent unprovided percentages!).",
      "common_trap": "One sharp conceptual/sign/unit trap examiners use on this topic",
      "key_takeaways": ["High-yield rule 1", "High-yield shortcut 2", "Exam check 3"]
    }},
    {{
      "type": "worked_example",
      "title": "Worked Example: ...",
      "problem": "Full JEE Main style numerical/conceptual problem in clear text + $...$",
      "steps": ["Step 1 ...", "Step 2 ...", "Step 3 ..."],
      "final_answer": "Exact answer with units"
    }},
    {{
      "type": "quiz",
      "title": "Quick Check (3 Questions)",
      "questions": [
        {{"id": "q1", "category": "concept", "prompt": "...", "options": ["Option A", "Option B", "Option C", "Option D"], "correct_index": 0, "explanation": "..."}},
        {{"id": "q2", "category": "application", "prompt": "...", "options": ["...", "...", "...", "..."], "correct_index": 1, "explanation": "..."}},
        {{"id": "q3", "category": "common_mistake", "prompt": "...", "options": ["...", "...", "...", "..."], "correct_index": 2, "explanation": "..."}}
      ]
    }}
  ]
}}

STRICT TEACHING & VISUAL RULES:
1. DEPTH OVER BREVITY: Do NOT summarize in 2 sentences! Write full, thorough, self-contained teaching notes across 3 distinct "explanation" sections (~120-200 words per section): (1) Intuition & Core Setup, (2) Step-by-Step Derivation & Principles, (3) Special JEE Cases, Extensions & Shortcuts. If Vector passages only cover a fraction of the topic, actively fill in the full JEE Main curriculum theory cleanly.
2. VISUAL PLACEMENT & SELECTION: Place each visual RIGHT BESIDE the explanation section it clarifies (not lumped together unless supporting adjacent points):
   - Reuse curated assets (mode="asset") or deterministic renderers (mode="renderer") first whenever they match (for Projectile Motion include BOTH "projectile_trajectory" diagram AND "projectile_motion_anim" simultaneous x+y animation; for Dimensional Analysis use "dimensional_comparison" static comparison).
   - For ANY topic WITHOUT a curated asset or parametric renderer above (e.g. Wheatstone bridge, Carnot cycle, Lens formula, SN1/SN2, Rotational torque/rolling, Gauss law), use mode="gemini_dynamic" with visual_kind="diagram"|"comparison"|"animation" and clear prompt_hint.
3. INSIGHT ACCURACY: In InsightBlock.jee_weightage, report ONLY exact numbers present in Verified SQL Weightage Stats (do NOT invent % weightage numbers).
4. MATH & FORMATTING PRECISION: Define every symbol with units in EquationBlock. Verify every algebraic identity, unit, and numeric computation carefully before finalizing JSON. Write plain clean text with KaTeX math ($...$ inline, EquationBlock.latex without $$) — NEVER output markdown **bold** asterisks or # headings. Set citations=[] cleanly.
5. Include 1 thorough "worked_example" (with complete steps) and 1 three-question "quiz" ("concept", "application", "common_mistake").

AVAILABLE VISUALS REGISTRY, DETERMINISTIC RENDERERS & GEMINI DYNAMIC MODE:
{registry_catalog}
"""

    user_content = (
        f"Verified JEE Main SQL Weightage Stats:\n{weightage_context}\n\n"
        f"Retrieved Study Passages:\n{notes_context}\n\n"
        f"Retrieved JEE Main PYQs:\n{pyq_context}\n\n"
        f"Student Topic / Request:\n{prompt}"
    )

    messages: list[dict[str, str]] = [{"role": "system", "content": system_prompt}]
    for turn in history[-4:]:
        messages.append({"role": turn.role, "content": turn.content})
    messages.append({"role": "user", "content": user_content})

    settings = get_settings()
    client = _get_groq_client()
    allowed_models = {settings.GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"}
    ordered: list[str] = []
    if preferred_model and preferred_model in allowed_models:
        ordered.append(preferred_model)
    ordered.extend([settings.GROQ_MODEL, "openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"])
    candidates = list(dict.fromkeys(ordered))

    token_budget = 5200 if reasoning_effort == "high" else (4800 if reasoning_effort == "medium" else 4400)
    last_exc: Exception | None = None

    for model_name in candidates:
        if not model_name:
            continue
        attempt_messages = list(messages)
        for attempt in range(2):
            try:
                create_kwargs: dict[str, Any] = {
                    "model": model_name,
                    "messages": attempt_messages,
                    "temperature": 0.2,
                    "max_completion_tokens": token_budget,
                    "response_format": {"type": "json_object"},
                }
                effective_effort = "high" if reasoning_effort == "high" else "medium"
                if "gpt-oss" in model_name:
                    create_kwargs["reasoning_effort"] = effective_effort

                completion = await asyncio.to_thread(
                    client.chat.completions.create,
                    **create_kwargs,
                )
                raw_content = _strip_json_fences(completion.choices[0].message.content or "")
                parsed = json.loads(raw_content)
                validated = MentorResponsePayload.model_validate(parsed)
                grounded = _sanitize_mentor_citations(validated, related_notes)
                enriched = _assign_visual_ids(_polish_mentor_blocks(_ensure_topic_visuals(prompt, grounded)))
                return enriched, model_name, related, related_notes
            except Exception as exc:
                last_exc = exc
                if attempt == 0:
                    attempt_messages = attempt_messages + [
                        {
                            "role": "user",
                            "content": (
                                f"Your previous JSON failed backend schema validation with error:\n{exc}\n\n"
                                "Return corrected strict JSON only. Ensure valid curated asset_id or renderer + params, "
                                "at least one explanation block, one visual block, and one 3-question quiz block."
                            ),
                        }
                    ]
                    continue

    raise HTTPException(
        status_code=502,
        detail=f"Mentor structured generation failed validation: {last_exc}",
    )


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
    """Stream Rankiee RAG answers (typed mentor blocks or line-by-line SSE events)."""
    is_trend, _, _, _ = _detect_trend_intent(prompt, subject)
    if _should_use_mentor_blocks(prompt, is_trend=is_trend, subject=subject):
        try:
            payload, model_used, related, related_notes = await generate_mentor_blocks(
                prompt=prompt,
                subject=subject,
                top_k=top_k,
                history=history,
                db=db,
                preferred_model=preferred_model,
                reasoning_effort=reasoning_effort,
            )
        except HTTPException as exc:
            yield _sse_frame("error", {"detail": exc.detail})
            return
        except Exception as exc:
            yield _sse_frame("error", {"detail": str(exc)})
            return

        yield _sse_frame(
            "sources",
            {
                "related_pyqs": [item.model_dump(mode="json") for item in related],
                "related_notes": [note.model_dump(mode="json") for note in related_notes],
            },
        )
        pending_gemini: list[VisualBlock] = []
        for block in payload.blocks:
            yield _sse_frame("mentor_block", {"block": block.model_dump(mode="json")})
            if block.type == "visual" and block.mode == "gemini_dynamic" and not block.svg_markup:
                pending_gemini.append(block)
            await asyncio.sleep(0.05)

        if pending_gemini:
            for completed in asyncio.as_completed(
                [_resolve_single_dynamic_visual(prompt, vis) for vis in pending_gemini]
            ):
                try:
                    resolved = await completed
                    yield _sse_frame(
                        "visual_ready",
                        {"visual_id": resolved.visual_id, "visual": resolved.model_dump(mode="json")},
                    )
                except Exception:
                    continue

        yield _sse_frame(
            "done",
            {
                "model_used": model_used,
                "structured": True,
                "answer_markdown": _mentor_payload_to_markdown(payload),
            },
        )
        return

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
