"""Segregated PYQ / Practice Engine endpoints."""

from __future__ import annotations

from collections import defaultdict
from fractions import Fraction
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.pyqs import (
    ChapterNode,
    ChapterSummaryResponse,
    ChapterYearTrend,
    PaginatedQuestionsResponse,
    PracticeFiltersResponse,
    PyqSubmitRequest,
    PyqSubmitResponse,
    QuestionItem,
    SubjectNode,
    TopicOption,
)
from app.services.analytics import (
    INITIAL_MASTERY,
    classify_behavior_tag,
    classify_mastery_tier,
    compute_ema_mastery,
)

router = APIRouter(prefix="/pyqs", tags=["Practice PYQs"])

DIFFICULTY_ORDER = {"Basic": 1, "Intermediate": 2, "Advanced": 3}


def _build_question_where(
    exam: str | None,
    subject: str | None,
    chapter: str | None,
    topic: str | None,
    year: int | None,
    shift: str | None,
    difficulty: str | None,
    question_type: str | None,
    attempt_status: str,
    user_id: UUID | None,
) -> tuple[list[str], dict[str, object]]:
    clauses: list[str] = ["q.is_verified = TRUE"]
    params: dict[str, object] = {}

    if exam and exam.upper() != "ALL":
        clauses.append("q.exam_code = :exam")
        params["exam"] = exam.upper()
    if subject:
        clauses.append("q.subject = :subject")
        params["subject"] = subject
    if chapter:
        clauses.append("q.chapter = :chapter")
        params["chapter"] = chapter
    if topic:
        clauses.append("q.topic = :topic")
        params["topic"] = topic
    if year is not None:
        clauses.append("q.year = :year")
        params["year"] = year
    if shift:
        clauses.append("q.shift = :shift")
        params["shift"] = shift
    if difficulty:
        clauses.append("q.difficulty = :difficulty")
        params["difficulty"] = difficulty
    if question_type:
        clauses.append("q.question_type = :question_type")
        params["question_type"] = question_type.upper()

    if user_id is not None and attempt_status != "all":
        params["user_id"] = str(user_id)
        if attempt_status == "attempted":
            clauses.append(
                "EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = :user_id)"
            )
        elif attempt_status == "unattempted":
            clauses.append(
                "NOT EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = :user_id)"
            )
        elif attempt_status == "wrong":
            clauses.append(
                """EXISTS (
                    SELECT 1 FROM question_attempts qa
                    WHERE qa.question_id = q.id AND qa.user_id = :user_id AND qa.is_correct = FALSE
                )"""
            )
        elif attempt_status == "correct":
            clauses.append(
                """EXISTS (
                    SELECT 1 FROM question_attempts qa
                    WHERE qa.question_id = q.id AND qa.user_id = :user_id AND qa.is_correct = TRUE
                )"""
            )
        elif attempt_status == "in_doubt_queue":
            clauses.append(
                """EXISTS (
                    SELECT 1 FROM doubt_queue dq
                    WHERE dq.question_id = q.id AND dq.user_id = :user_id AND dq.status != 'cleared'
                )"""
            )

    return clauses, params


@router.get("/filters", response_model=PracticeFiltersResponse)
async def get_practice_filters(
    exam: str = Query(default="JEE_MAIN", description="Exam code or ALL"),
    subject: str | None = Query(default=None),
    chapter: str | None = Query(default=None),
    year: int | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    question_type: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> PracticeFiltersResponse:
    """Return hierarchical segregation options: Subject -> Chapter -> Topic, plus years, difficulties, and types."""
    clauses, params = _build_question_where(
        exam=exam,
        subject=subject,
        chapter=chapter,
        topic=None,
        year=year,
        shift=None,
        difficulty=difficulty,
        question_type=question_type,
        attempt_status="all",
        user_id=None,
    )
    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    tree_sql = text(
        f"""
        SELECT q.subject, q.chapter, q.topic, COUNT(*)::int AS cnt
        FROM questions q
        {where_sql}
        GROUP BY q.subject, q.chapter, q.topic
        ORDER BY q.subject ASC, q.chapter ASC, q.topic ASC
        """
    )
    year_sql = text(
        f"""
        SELECT q.subject, q.chapter, q.year, COUNT(*)::int AS cnt
        FROM questions q
        {where_sql}
        GROUP BY q.subject, q.chapter, q.year
        """
    )
    shift_clauses, shift_params = _build_question_where(
        exam=exam,
        subject=subject,
        chapter=None,
        topic=None,
        year=year,
        shift=None,
        difficulty=None,
        question_type=None,
        attempt_status="all",
        user_id=None,
    )
    shift_where_sql = f"WHERE {' AND '.join(shift_clauses)}" if shift_clauses else ""
    shift_sql = text(
        f"""
        SELECT q.subject, q.year, COUNT(DISTINCT NULLIF(TRIM(q.shift), ''))::int AS n_shifts
        FROM questions q
        {shift_where_sql}
        GROUP BY q.subject, q.year
        """
    )
    meta_sql = text(
        f"""
        SELECT
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.year ORDER BY q.year DESC), NULL) AS years,
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.difficulty), NULL) AS difficulties,
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.question_type ORDER BY q.question_type ASC), NULL) AS question_types,
            COUNT(*)::int AS total_questions
        FROM questions q
        {where_sql}
        """
    )

    tree_rows = (await db.execute(tree_sql, params)).mappings().all()
    year_rows = (await db.execute(year_sql, params)).mappings().all()
    shift_rows = (await db.execute(shift_sql, shift_params)).mappings().all()
    meta_row = (await db.execute(meta_sql, params)).mappings().one()

    # Build Subject -> Chapter -> Topic hierarchy
    subject_totals: dict[str, int] = defaultdict(int)
    chapter_totals: dict[tuple[str, str], int] = defaultdict(int)
    topics_by_chapter: dict[tuple[str, str], list[TopicOption]] = defaultdict(list)
    year_counts_by_chapter: dict[tuple[str, str], dict[int, int]] = defaultdict(dict)
    shifts_by_subject_year: dict[tuple[str, int], int] = {}

    for row in tree_rows:
        subj = row["subject"]
        chap = row["chapter"]
        top = row["topic"]
        cnt = row["cnt"]
        subject_totals[subj] += cnt
        chapter_totals[(subj, chap)] += cnt
        topics_by_chapter[(subj, chap)].append(TopicOption(topic=top, count=cnt))

    for srow in shift_rows:
        yr = srow["year"]
        if yr is not None and srow["n_shifts"] > 0:
            shifts_by_subject_year[(srow["subject"], int(yr))] = srow["n_shifts"]

    for yrow in year_rows:
        yr = yrow["year"]
        if yr is not None:
            year_counts_by_chapter[(yrow["subject"], yrow["chapter"])][int(yr)] = yrow["cnt"]

    year_avg_by_chapter: dict[tuple[str, str], dict[int, float]] = defaultdict(dict)
    for (subj, chap), counts_map in year_counts_by_chapter.items():
        for yr, cnt in counts_map.items():
            n_shifts = shifts_by_subject_year.get((subj, yr), 0)
            if n_shifts > 0:
                year_avg_by_chapter[(subj, chap)][yr] = round(cnt / n_shifts, 1)

    subjects_out: list[SubjectNode] = []
    for subj in sorted(subject_totals.keys()):
        chapters_for_subj = [c for (s, c) in sorted(chapter_totals.keys()) if s == subj]
        chapter_nodes = [
            ChapterNode(
                chapter=chap,
                count=chapter_totals[(subj, chap)],
                year_counts=year_counts_by_chapter[(subj, chap)],
                year_avg_per_shift=year_avg_by_chapter[(subj, chap)],
                topics=topics_by_chapter[(subj, chap)],
            )
            for chap in chapters_for_subj
        ]
        subjects_out.append(
            SubjectNode(
                subject=subj,
                count=subject_totals[subj],
                chapters=chapter_nodes,
            )
        )

    difficulties_sorted = sorted(
        list(meta_row["difficulties"] or []),
        key=lambda d: DIFFICULTY_ORDER.get(d, 99),
    )

    return PracticeFiltersResponse(
        exam_code=exam.upper(),
        total_questions=meta_row["total_questions"] or 0,
        years=list(meta_row["years"] or []),
        difficulties=difficulties_sorted,
        question_types=list(meta_row["question_types"] or []),
        subjects=subjects_out,
    )


@router.get("/chapter-summary", response_model=ChapterSummaryResponse)
async def get_chapter_summary(
    subject: str = Query(..., description="Subject name (e.g. Physics, Chemistry, Mathematics)"),
    chapter: str = Query(..., description="Exact chapter name"),
    exam: str = Query(default="JEE_MAIN", description="Exam code or ALL"),
    db: AsyncSession = Depends(get_db),
) -> ChapterSummaryResponse:
    """Return year-wise breakdown, shift averages, and topics for a specific chapter."""
    exam_upper = exam.upper()
    params = {"exam": exam_upper, "subject": subject, "chapter": chapter}

    year_type_sql = text(
        """
        SELECT q.year, q.question_type, COUNT(*)::int AS cnt
        FROM questions q
        WHERE q.is_verified = TRUE
          AND (:exam = 'ALL' OR q.exam_code = :exam)
          AND q.subject = :subject
          AND q.chapter = :chapter
        GROUP BY q.year, q.question_type
        ORDER BY q.year ASC
        """
    )
    topics_sql = text(
        """
        SELECT q.topic, COUNT(*)::int AS cnt
        FROM questions q
        WHERE q.is_verified = TRUE
          AND (:exam = 'ALL' OR q.exam_code = :exam)
          AND q.subject = :subject
          AND q.chapter = :chapter
        GROUP BY q.topic
        ORDER BY cnt DESC, q.topic ASC
        """
    )
    shifts_sql = text(
        """
        SELECT q.year, COUNT(DISTINCT NULLIF(TRIM(q.shift), ''))::int AS n_shifts
        FROM questions q
        WHERE q.is_verified = TRUE
          AND (:exam = 'ALL' OR q.exam_code = :exam)
          AND q.subject = :subject
        GROUP BY q.year
        """
    )

    yt_rows = (await db.execute(year_type_sql, params)).mappings().all()
    topic_rows = (await db.execute(topics_sql, params)).mappings().all()
    shift_rows = (await db.execute(shifts_sql, {"exam": exam_upper, "subject": subject})).mappings().all()

    shifts_map: dict[int, int] = {
        int(r["year"]): int(r["n_shifts"])
        for r in shift_rows
        if r["year"] is not None
    }

    by_year: dict[int, dict[str, int]] = defaultdict(lambda: {"total": 0, "mcq": 0, "numerical": 0})
    mcq_total = 0
    numerical_total = 0
    total_questions = 0

    for row in yt_rows:
        cnt = int(row["cnt"])
        qtype = (row["question_type"] or "").upper()
        total_questions += cnt
        if qtype == "MCQ":
            mcq_total += cnt
        elif qtype == "NUMERICAL":
            numerical_total += cnt

        yr = row["year"]
        if yr is not None:
            yr_int = int(yr)
            by_year[yr_int]["total"] += cnt
            if qtype == "MCQ":
                by_year[yr_int]["mcq"] += cnt
            elif qtype == "NUMERICAL":
                by_year[yr_int]["numerical"] += cnt

    year_counts: dict[int, int] = {}
    year_avg_per_shift: dict[int, float] = {}
    trends: list[ChapterYearTrend] = []

    for yr_int in sorted(by_year.keys()):
        data = by_year[yr_int]
        n_shifts = shifts_map.get(yr_int, 0)
        avg = round(data["total"] / n_shifts, 1) if n_shifts > 0 else 0.0
        year_counts[yr_int] = data["total"]
        year_avg_per_shift[yr_int] = avg
        trends.append(
            ChapterYearTrend(
                year=yr_int,
                shifts=n_shifts,
                total=data["total"],
                mcq=data["mcq"],
                numerical=data["numerical"],
                avg_per_shift=avg,
            )
        )

    topics = [TopicOption(topic=r["topic"], count=r["cnt"]) for r in topic_rows]

    return ChapterSummaryResponse(
        exam_code=exam_upper,
        subject=subject,
        chapter=chapter,
        total_questions=total_questions,
        year_counts=year_counts,
        year_avg_per_shift=year_avg_per_shift,
        mcq_count=mcq_total,
        numerical_count=numerical_total,
        topics=topics,
        trends=trends,
    )


@router.get("", response_model=PaginatedQuestionsResponse)
async def list_segregated_pyqs(
    exam: str = Query(default="JEE_MAIN"),
    subject: str | None = Query(default=None),
    chapter: str | None = Query(default=None),
    topic: str | None = Query(default=None),
    year: int | None = Query(default=None),
    shift: str | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    question_type: str | None = Query(default=None),
    attempt_status: Literal["all", "attempted", "unattempted", "wrong", "correct", "in_doubt_queue"] = Query(default="all"),
    user_id: UUID | None = Query(default=None),
    include_ids: list[UUID] | None = Query(default=None),
    exclude_ids: list[UUID] | None = Query(default=None),
    order: Literal["default", "random", "year_desc", "year_asc", "difficulty"] = Query(default="default"),
    include_solutions: bool = Query(default=False),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> PaginatedQuestionsResponse:
    """Retrieve segregated PYQs; defaults to random selection when no specific filter is chosen."""
    clauses, params = _build_question_where(
        exam=exam,
        subject=subject,
        chapter=chapter,
        topic=topic,
        year=year,
        shift=shift,
        difficulty=difficulty,
        question_type=question_type,
        attempt_status=attempt_status,
        user_id=user_id,
    )
    if include_ids is not None:
        if not include_ids:
            return PaginatedQuestionsResponse(
                total=0, limit=limit, offset=offset, order_applied="none", items=[]
            )
        clauses.append("q.id = ANY(:include_ids)")
        params["include_ids"] = [str(qid) for qid in include_ids]
    if exclude_ids:
        clauses.append("NOT (q.id = ANY(:exclude_ids))")
        params["exclude_ids"] = [str(qid) for qid in exclude_ids]

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    has_specific_filter = any(
        [
            subject,
            chapter,
            topic,
            year is not None,
            shift,
            difficulty,
            question_type,
            attempt_status != "all",
            include_ids is not None,
            bool(exclude_ids),
        ]
    )
    if order == "random" or (order == "default" and not has_specific_filter):
        order_sql = "ORDER BY RANDOM()"
        order_applied = "random"
    elif order == "year_asc":
        order_sql = "ORDER BY q.year ASC NULLS LAST, q.subject ASC, q.chapter ASC, q.id ASC"
        order_applied = "year_asc"
    elif order == "difficulty":
        order_sql = (
            "ORDER BY CASE q.difficulty WHEN 'Basic' THEN 1 WHEN 'Intermediate' THEN 2 "
            "WHEN 'Advanced' THEN 3 ELSE 4 END ASC, q.year DESC NULLS LAST, q.id ASC"
        )
        order_applied = "difficulty"
    else:
        order_sql = "ORDER BY q.year DESC NULLS LAST, q.subject ASC, q.chapter ASC, q.id ASC"
        order_applied = "year_desc"

    count_sql = text(f"SELECT COUNT(*)::int FROM questions q {where_sql}")
    total = (await db.execute(count_sql, params)).scalar_one()

    mastery_select = (
        "tm.mastery_score, la.is_correct AS last_is_correct"
        if user_id is not None
        else "NULL::float AS mastery_score, NULL::boolean AS last_is_correct"
    )
    mastery_join = (
        """
        LEFT JOIN topic_mastery tm
            ON tm.user_id = :user_id
           AND tm.exam_code = q.exam_code
           AND tm.subject = q.subject
           AND tm.chapter = q.chapter
           AND tm.topic = q.topic
        LEFT JOIN LATERAL (
            SELECT qa.is_correct
            FROM question_attempts qa
            WHERE qa.user_id = :user_id AND qa.question_id = q.id
            ORDER BY qa.created_at DESC
            LIMIT 1
        ) la ON TRUE
        """
        if user_id is not None
        else ""
    )

    query_params = {**params, "limit": limit, "offset": offset}
    if user_id is not None:
        query_params["user_id"] = str(user_id)

    select_sql = text(
        f"""
        SELECT
            q.id, q.exam_code, q.subject, q.chapter, q.topic,
            q.year, q.shift, q.difficulty, q.question_type,
            q.expected_time_seconds, q.marks_correct, q.marks_incorrect,
            q.content_latex, q.options_json, q.image_url, q.hint,
            q.repeat_frequency, q.solution_latex, q.video_solution_url,
            q.correct_answer, {mastery_select}
        FROM questions q
        {mastery_join}
        {where_sql}
        {order_sql}
        LIMIT :limit OFFSET :offset
        """
    )

    rows = (await db.execute(select_sql, query_params)).mappings().all()

    items: list[QuestionItem] = []
    for r in rows:
        m_score = r["mastery_score"]
        last_correct = r["last_is_correct"]
        if user_id is None:
            u_status = None
        elif last_correct is None:
            u_status = "unattempted"
        elif last_correct:
            u_status = "correct"
        else:
            u_status = "wrong"

        items.append(
            QuestionItem(
                id=r["id"],
                exam_code=r["exam_code"],
                subject=r["subject"],
                chapter=r["chapter"],
                topic=r["topic"],
                year=r["year"],
                shift=r["shift"],
                difficulty=r["difficulty"],
                question_type=r["question_type"],
                expected_time_seconds=r["expected_time_seconds"],
                marks_correct=r["marks_correct"],
                marks_incorrect=r["marks_incorrect"],
                content_latex=r["content_latex"],
                options_json=r["options_json"],
                image_url=r["image_url"],
                hint=r["hint"],
                repeat_frequency=r["repeat_frequency"] or 1,
                solution_latex=r["solution_latex"] if include_solutions else None,
                video_solution_url=r["video_solution_url"] if include_solutions else None,
                correct_answer=r["correct_answer"] if include_solutions else None,
                mastery_score=m_score,
                mastery_tier=classify_mastery_tier(m_score) if m_score is not None else None,
                user_attempt_status=u_status,
            )
        )

    return PaginatedQuestionsResponse(
        total=total,
        limit=limit,
        offset=offset,
        order_applied=order_applied,
        items=items,
    )


@router.post("/check")
async def check_pyq_answer_preview(
    question_id: UUID = Query(...),
    selected_answer: str = Query(..., min_length=1),
    db: AsyncSession = Depends(get_db),
) -> dict[str, object]:
    """Stateless answer check for practice preview without requiring user_id."""
    q_sql = text(
        """
        SELECT id, question_type, marks_correct, marks_incorrect,
               correct_answer, solution_latex, video_solution_url
        FROM questions
        WHERE id = :question_id
        """
    )
    q = (await db.execute(q_sql, {"question_id": str(question_id)})).mappings().first()
    if q is None:
        raise HTTPException(status_code=404, detail="Question not found")

    is_correct = _check_answer(q["question_type"], selected_answer, q["correct_answer"])
    return {
        "question_id": str(q["id"]),
        "is_correct": is_correct,
        "correct_answer": q["correct_answer"],
        "marks_awarded": q["marks_correct"] if is_correct else q["marks_incorrect"],
        "solution_latex": q["solution_latex"],
        "video_solution_url": q["video_solution_url"],
    }


def _parse_numeric(val: str) -> float | None:
    s = val.strip()
    try:
        return float(s)
    except ValueError:
        try:
            return float(Fraction(s))
        except (ValueError, ZeroDivisionError):
            return None


def _check_answer(question_type: str, selected: str, correct: str) -> bool:
    s = selected.strip()
    candidates = [part.strip() for part in correct.split(" or ") if part.strip()]
    if not candidates:
        candidates = [correct.strip()]

    if question_type == "NUMERICAL":
        s_num = _parse_numeric(s)
        for c in candidates:
            c_num = _parse_numeric(c)
            if s_num is not None and c_num is not None and abs(s_num - c_num) <= 1e-2:
                return True
            if s.lower() == c.lower():
                return True
        return False

    return any(s.upper() == c.upper() for c in candidates)


@router.post("/submit", response_model=PyqSubmitResponse)
async def submit_pyq_attempt(
    payload: PyqSubmitRequest,
    db: AsyncSession = Depends(get_db),
) -> PyqSubmitResponse:
    """Grade a PYQ attempt, log telemetry, and update topic_mastery via EMA."""
    q_sql = text(
        """
        SELECT id, exam_code, subject, chapter, topic, question_type,
               expected_time_seconds, marks_correct, marks_incorrect,
               correct_answer, solution_latex, video_solution_url
        FROM questions
        WHERE id = :question_id
        """
    )
    q = (await db.execute(q_sql, {"question_id": str(payload.question_id)})).mappings().first()
    if q is None:
        raise HTTPException(status_code=404, detail="Question not found")

    is_correct = _check_answer(q["question_type"], payload.selected_answer, q["correct_answer"])
    marks_awarded = q["marks_correct"] if is_correct else q["marks_incorrect"]
    behavior_tag = classify_behavior_tag(
        is_correct=is_correct,
        time_spent_seconds=payload.time_spent_seconds,
        expected_time_seconds=q["expected_time_seconds"],
    )

    attempt_sql = text(
        """
        INSERT INTO question_attempts (
            user_id, question_id, mode, selected_answer,
            is_correct, time_spent_seconds, behavior_tag
        ) VALUES (
            :user_id, :question_id, :mode, :selected_answer,
            :is_correct, :time_spent_seconds, :behavior_tag
        )
        """
    )
    await db.execute(
        attempt_sql,
        {
            "user_id": str(payload.user_id),
            "question_id": str(payload.question_id),
            "mode": payload.mode,
            "selected_answer": payload.selected_answer.strip(),
            "is_correct": is_correct,
            "time_spent_seconds": payload.time_spent_seconds,
            "behavior_tag": behavior_tag,
        },
    )

    tm_lookup_sql = text(
        """
        SELECT attempts_count, correct_count, avg_time_seconds, mastery_score
        FROM topic_mastery
        WHERE user_id = :user_id
          AND exam_code = :exam_code
          AND subject = :subject
          AND chapter = :chapter
          AND topic = :topic
        """
    )
    tm_key = {
        "user_id": str(payload.user_id),
        "exam_code": q["exam_code"],
        "subject": q["subject"],
        "chapter": q["chapter"],
        "topic": q["topic"],
    }
    existing_tm = (await db.execute(tm_lookup_sql, tm_key)).mappings().first()

    old_mastery = existing_tm["mastery_score"] if existing_tm else INITIAL_MASTERY
    old_attempts = existing_tm["attempts_count"] if existing_tm else 0
    old_correct = existing_tm["correct_count"] if existing_tm else 0
    old_avg_time = existing_tm["avg_time_seconds"] if existing_tm else 0.0

    new_attempts = old_attempts + 1
    new_correct = old_correct + (1 if is_correct else 0)
    new_avg_time = ((old_avg_time * old_attempts) + payload.time_spent_seconds) / new_attempts
    new_mastery = compute_ema_mastery(
        old_mastery=old_mastery,
        is_correct=is_correct,
        time_spent_seconds=payload.time_spent_seconds,
        expected_time_seconds=q["expected_time_seconds"],
    )

    upsert_tm_sql = text(
        """
        INSERT INTO topic_mastery (
            user_id, exam_code, subject, chapter, topic,
            attempts_count, correct_count, avg_time_seconds, mastery_score, last_practiced_at
        ) VALUES (
            :user_id, :exam_code, :subject, :chapter, :topic,
            :attempts_count, :correct_count, :avg_time_seconds, :mastery_score, NOW()
        )
        ON CONFLICT (user_id, exam_code, subject, chapter, topic) DO UPDATE SET
            attempts_count = EXCLUDED.attempts_count,
            correct_count = EXCLUDED.correct_count,
            avg_time_seconds = EXCLUDED.avg_time_seconds,
            mastery_score = EXCLUDED.mastery_score,
            last_practiced_at = NOW()
        """
    )
    await db.execute(
        upsert_tm_sql,
        {
            **tm_key,
            "attempts_count": new_attempts,
            "correct_count": new_correct,
            "avg_time_seconds": round(new_avg_time, 2),
            "mastery_score": new_mastery,
        },
    )
    await db.commit()

    return PyqSubmitResponse(
        question_id=payload.question_id,
        is_correct=is_correct,
        correct_answer=q["correct_answer"],
        marks_awarded=marks_awarded,
        time_spent_seconds=payload.time_spent_seconds,
        expected_time_seconds=q["expected_time_seconds"],
        behavior_tag=behavior_tag,
        mastery_score=new_mastery,
        mastery_tier=classify_mastery_tier(new_mastery),
        solution_latex=q["solution_latex"],
        video_solution_url=q["video_solution_url"],
    )
