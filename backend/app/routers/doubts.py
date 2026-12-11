"""Spaced-Repetition Doubt Queue endpoints (FIFO default + multi-dimensional segregation)."""

from __future__ import annotations

from collections import defaultdict
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.routers.pyqs import DIFFICULTY_ORDER, _check_answer
from app.schemas.doubts import (
    DEFAULT_DEMO_USER_ID,
    DoubtCounts,
    DoubtFiltersResponse,
    DoubtItem,
    DoubtReviewRequest,
    DoubtReviewResponse,
    DoubtUpsertRequest,
    PaginatedDoubtsResponse,
)
from app.schemas.pyqs import ChapterNode, SubjectNode, TopicOption

router = APIRouter(prefix="/doubts", tags=["Doubt Queue"])


async def _get_doubt_counts(db: AsyncSession, user_id: UUID) -> DoubtCounts:
    sql = text(
        """
        SELECT
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'unresolved')::int AS unresolved,
            COUNT(*) FILTER (WHERE status = 'reviewed')::int AS reviewed,
            COUNT(*) FILTER (WHERE status = 'cleared')::int AS cleared,
            COUNT(*) FILTER (WHERE status != 'cleared' AND next_review_at <= NOW())::int AS due_today
        FROM doubt_queue
        WHERE user_id = :user_id
        """
    )
    row = (await db.execute(sql, {"user_id": str(user_id)})).mappings().one()
    return DoubtCounts(**row)


def _build_doubt_where(
    user_id: UUID,
    exam: str | None,
    subject: str | None,
    chapter: str | None,
    topic: str | None,
    year: int | None,
    difficulty: str | None,
    question_type: str | None,
    failure_tag: str | None,
    status: str,
) -> tuple[list[str], dict[str, object]]:
    clauses = ["dq.user_id = :user_id"]
    params: dict[str, object] = {"user_id": str(user_id)}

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
    if difficulty:
        clauses.append("q.difficulty = :difficulty")
        params["difficulty"] = difficulty
    if question_type:
        clauses.append("q.question_type = :question_type")
        params["question_type"] = question_type.upper()
    if failure_tag:
        clauses.append("dq.failure_tag = :failure_tag")
        params["failure_tag"] = failure_tag

    if status == "due_today":
        clauses.append("dq.status != 'cleared' AND dq.next_review_at <= NOW()")
    elif status in {"unresolved", "reviewed", "cleared"}:
        clauses.append("dq.status = :status")
        params["status"] = status

    return clauses, params


@router.post("", response_model=DoubtItem)
async def add_to_doubt_queue(
    payload: DoubtUpsertRequest,
    db: AsyncSession = Depends(get_db),
) -> DoubtItem:
    """Upsert a question into the Doubt Queue with 1-tap failure_tag and +3d schedule."""
    q_exists = (
        await db.execute(
            text("SELECT id FROM questions WHERE id = :qid"),
            {"qid": str(payload.question_id)},
        )
    ).first()
    if q_exists is None:
        raise HTTPException(status_code=404, detail="Question not found")

    upsert_sql = text(
        """
        INSERT INTO doubt_queue (
            user_id, question_id, status, failure_tag, student_note,
            review_streak, next_review_at, created_at, updated_at
        ) VALUES (
            :user_id, :question_id, 'unresolved', :failure_tag, :student_note,
            0, NOW() + INTERVAL '3 days', NOW(), NOW()
        )
        ON CONFLICT (user_id, question_id) DO UPDATE SET
            status = 'unresolved',
            failure_tag = EXCLUDED.failure_tag,
            student_note = COALESCE(EXCLUDED.student_note, doubt_queue.student_note),
            review_streak = 0,
            next_review_at = NOW() + INTERVAL '3 days',
            updated_at = NOW()
        RETURNING id
        """
    )
    doubt_id = (
        await db.execute(
            upsert_sql,
            {
                "user_id": str(payload.user_id),
                "question_id": str(payload.question_id),
                "failure_tag": payload.failure_tag,
                "student_note": payload.student_note,
            },
        )
    ).scalar_one()
    await db.commit()

    fetch_sql = text(
        """
        SELECT
            dq.id AS doubt_id, dq.question_id, dq.status, dq.failure_tag, dq.student_note,
            dq.review_streak, dq.next_review_at, dq.created_at, dq.updated_at,
            q.exam_code, q.subject, q.chapter, q.topic, q.year, q.shift,
            q.difficulty, q.question_type, q.content_latex, q.options_json,
            q.image_url, q.solution_latex
        FROM doubt_queue dq
        JOIN questions q ON q.id = dq.question_id
        WHERE dq.id = :doubt_id
        """
    )
    row = (await db.execute(fetch_sql, {"doubt_id": str(doubt_id)})).mappings().one()
    return DoubtItem(**row)


@router.get("/ids")
async def list_doubt_question_ids(
    user_id: UUID = Query(default=DEFAULT_DEMO_USER_ID),
    db: AsyncSession = Depends(get_db),
) -> dict[str, list[str]]:
    """Return question_ids currently in the user's Doubt Queue (for Practice UI badges)."""
    rows = (
        await db.execute(
            text("SELECT question_id::text FROM doubt_queue WHERE user_id = :user_id ORDER BY created_at ASC"),
            {"user_id": str(user_id)},
        )
    ).scalars().all()
    return {"question_ids": list(rows)}


@router.get("/filters", response_model=DoubtFiltersResponse)
async def get_doubt_filters(
    user_id: UUID = Query(default=DEFAULT_DEMO_USER_ID),
    exam: str = Query(default="JEE_MAIN"),
    db: AsyncSession = Depends(get_db),
) -> DoubtFiltersResponse:
    """Return hierarchical segregation options & counts for questions in the Doubt Queue."""
    counts = await _get_doubt_counts(db, user_id)
    clauses, params = _build_doubt_where(
        user_id=user_id,
        exam=exam,
        subject=None,
        chapter=None,
        topic=None,
        year=None,
        difficulty=None,
        question_type=None,
        failure_tag=None,
        status="all",
    )
    where_sql = f"WHERE {' AND '.join(clauses)}"

    tree_sql = text(
        f"""
        SELECT q.subject, q.chapter, q.topic, COUNT(*)::int AS cnt
        FROM doubt_queue dq
        JOIN questions q ON q.id = dq.question_id
        {where_sql}
        GROUP BY q.subject, q.chapter, q.topic
        ORDER BY q.subject ASC, q.chapter ASC, q.topic ASC
        """
    )
    meta_sql = text(
        f"""
        SELECT
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.year ORDER BY q.year DESC), NULL) AS years,
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.difficulty), NULL) AS difficulties,
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT q.question_type ORDER BY q.question_type ASC), NULL) AS question_types,
            ARRAY_REMOVE(ARRAY_AGG(DISTINCT dq.failure_tag ORDER BY dq.failure_tag ASC), NULL) AS failure_tags
        FROM doubt_queue dq
        JOIN questions q ON q.id = dq.question_id
        {where_sql}
        """
    )

    tree_rows = (await db.execute(tree_sql, params)).mappings().all()
    meta_row = (await db.execute(meta_sql, params)).mappings().one()

    subject_totals: dict[str, int] = defaultdict(int)
    chapter_totals: dict[tuple[str, str], int] = defaultdict(int)
    topics_by_chapter: dict[tuple[str, str], list[TopicOption]] = defaultdict(list)

    for r in tree_rows:
        subject_totals[r["subject"]] += r["cnt"]
        chapter_totals[(r["subject"], r["chapter"])] += r["cnt"]
        topics_by_chapter[(r["subject"], r["chapter"])].append(
            TopicOption(topic=r["topic"], count=r["cnt"])
        )

    subjects_out = [
        SubjectNode(
            subject=subj,
            count=subject_totals[subj],
            chapters=[
                ChapterNode(
                    chapter=chap,
                    count=chapter_totals[(subj, chap)],
                    topics=topics_by_chapter[(subj, chap)],
                )
                for (s, chap) in sorted(chapter_totals.keys())
                if s == subj
            ],
        )
        for subj in sorted(subject_totals.keys())
    ]

    difficulties_sorted = sorted(
        list(meta_row["difficulties"] or []),
        key=lambda d: DIFFICULTY_ORDER.get(d, 99),
    )

    return DoubtFiltersResponse(
        counts=counts,
        years=list(meta_row["years"] or []),
        difficulties=difficulties_sorted,
        question_types=list(meta_row["question_types"] or []),
        failure_tags=list(meta_row["failure_tags"] or []),
        subjects=subjects_out,
    )


@router.get("", response_model=PaginatedDoubtsResponse)
async def list_doubt_queue(
    user_id: UUID = Query(default=DEFAULT_DEMO_USER_ID),
    exam: str = Query(default="JEE_MAIN"),
    subject: str | None = Query(default=None),
    chapter: str | None = Query(default=None),
    topic: str | None = Query(default=None),
    year: int | None = Query(default=None),
    difficulty: str | None = Query(default=None),
    question_type: str | None = Query(default=None),
    failure_tag: str | None = Query(default=None),
    status: Literal["all", "unresolved", "reviewed", "cleared", "due_today"] = Query(default="all"),
    order: Literal["fifo", "lifo", "due_first"] = Query(default="fifo"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> PaginatedDoubtsResponse:
    """List Doubt Queue items in FIFO order by default, with full segregation."""
    counts = await _get_doubt_counts(db, user_id)
    clauses, params = _build_doubt_where(
        user_id=user_id,
        exam=exam,
        subject=subject,
        chapter=chapter,
        topic=topic,
        year=year,
        difficulty=difficulty,
        question_type=question_type,
        failure_tag=failure_tag,
        status=status,
    )
    where_sql = f"WHERE {' AND '.join(clauses)}"

    if order == "lifo":
        order_sql = "ORDER BY dq.created_at DESC, dq.id DESC"
    elif order == "due_first":
        order_sql = "ORDER BY dq.next_review_at ASC, dq.created_at ASC, dq.id ASC"
    else:
        order_sql = "ORDER BY dq.created_at ASC, dq.id ASC"

    total = (
        await db.execute(
            text(f"SELECT COUNT(*)::int FROM doubt_queue dq JOIN questions q ON q.id = dq.question_id {where_sql}"),
            params,
        )
    ).scalar_one()

    rows = (
        await db.execute(
            text(
                f"""
                SELECT
                    dq.id AS doubt_id, dq.question_id, dq.status, dq.failure_tag, dq.student_note,
                    dq.review_streak, dq.next_review_at, dq.created_at, dq.updated_at,
                    q.exam_code, q.subject, q.chapter, q.topic, q.year, q.shift,
                    q.difficulty, q.question_type, q.content_latex, q.options_json,
                    q.image_url, q.solution_latex
                FROM doubt_queue dq
                JOIN questions q ON q.id = dq.question_id
                {where_sql}
                {order_sql}
                LIMIT :limit OFFSET :offset
                """
            ),
            {**params, "limit": limit, "offset": offset},
        )
    ).mappings().all()

    return PaginatedDoubtsResponse(
        total=total,
        limit=limit,
        offset=offset,
        order_applied=order,
        counts=counts,
        items=[DoubtItem(**r) for r in rows],
    )


@router.get("/due-drill", response_model=list[DoubtItem])
async def get_daily_due_drill(
    user_id: UUID = Query(default=DEFAULT_DEMO_USER_ID),
    limit: int = Query(default=10, ge=1, le=20),
    db: AsyncSession = Depends(get_db),
) -> list[DoubtItem]:
    """Return up to 10 due Doubt Queue items in FIFO order for daily spaced-repetition clearing."""
    rows = (
        await db.execute(
            text(
                """
                SELECT
                    dq.id AS doubt_id, dq.question_id, dq.status, dq.failure_tag, dq.student_note,
                    dq.review_streak, dq.next_review_at, dq.created_at, dq.updated_at,
                    q.exam_code, q.subject, q.chapter, q.topic, q.year, q.shift,
                    q.difficulty, q.question_type, q.content_latex, q.options_json,
                    q.image_url, q.solution_latex
                FROM doubt_queue dq
                JOIN questions q ON q.id = dq.question_id
                WHERE dq.user_id = :user_id
                  AND dq.status != 'cleared'
                  AND dq.next_review_at <= NOW()
                ORDER BY dq.created_at ASC, dq.id ASC
                LIMIT :limit
                """
            ),
            {"user_id": str(user_id), "limit": limit},
        )
    ).mappings().all()
    return [DoubtItem(**r) for r in rows]


@router.post("/{doubt_id}/review", response_model=DoubtReviewResponse)
async def review_doubt_item(
    doubt_id: UUID,
    payload: DoubtReviewRequest,
    db: AsyncSession = Depends(get_db),
) -> DoubtReviewResponse:
    """Process retry attempt and advance spaced-repetition state machine."""
    row = (
        await db.execute(
            text(
                """
                SELECT dq.id, dq.user_id, dq.question_id, dq.review_streak,
                       q.question_type, q.correct_answer, q.solution_latex
                FROM doubt_queue dq
                JOIN questions q ON q.id = dq.question_id
                WHERE dq.id = :doubt_id
                """
            ),
            {"doubt_id": str(doubt_id)},
        )
    ).mappings().first()
    if row is None:
        raise HTTPException(status_code=404, detail="Doubt item not found")

    is_correct = _check_answer(row["question_type"], payload.selected_answer, row["correct_answer"])

    if is_correct:
        new_streak = row["review_streak"] + 1
        new_status = "cleared" if new_streak >= 2 else "reviewed"
        interval_days = 14 if new_streak == 1 else 30
    else:
        new_streak = 0
        new_status = "unresolved"
        interval_days = 2

    updated = (
        await db.execute(
            text(
                """
                UPDATE doubt_queue
                SET status = :status,
                    review_streak = :streak,
                    next_review_at = NOW() + (:days || ' days')::interval,
                    updated_at = NOW()
                WHERE id = :doubt_id
                RETURNING next_review_at
                """
            ),
            {
                "doubt_id": str(doubt_id),
                "status": new_status,
                "streak": new_streak,
                "days": str(interval_days),
            },
        )
    ).scalar_one()

    await db.execute(
        text(
            """
            INSERT INTO question_attempts (
                user_id, question_id, mode, selected_answer, is_correct, time_spent_seconds
            ) VALUES (
                :user_id, :question_id, 'doubt_review', :selected_answer, :is_correct, :time_spent
            )
            """
        ),
        {
            "user_id": str(row["user_id"]),
            "question_id": str(row["question_id"]),
            "selected_answer": payload.selected_answer.strip(),
            "is_correct": is_correct,
            "time_spent": payload.time_spent_seconds,
        },
    )
    await db.commit()

    return DoubtReviewResponse(
        doubt_id=doubt_id,
        question_id=row["question_id"],
        is_correct=is_correct,
        correct_answer=row["correct_answer"],
        status=new_status,
        review_streak=new_streak,
        next_review_at=updated,
        solution_latex=row["solution_latex"],
    )


@router.delete("/{doubt_id}")
async def remove_from_doubt_queue(
    doubt_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> dict[str, str]:
    """Remove a question from the Doubt Queue."""
    res = await db.execute(
        text("DELETE FROM doubt_queue WHERE id = :doubt_id RETURNING id"),
        {"doubt_id": str(doubt_id)},
    )
    deleted = res.scalar_one_or_none()
    if deleted is None:
        raise HTTPException(status_code=404, detail="Doubt item not found")
    await db.commit()
    return {"status": "deleted", "doubt_id": str(deleted)}
