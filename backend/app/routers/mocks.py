"""Mock Test Engine endpoints: generation, realistic subject timers, grading, diagnostics & Mistake Replay."""

from __future__ import annotations

import json
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.routers.pyqs import _check_answer
from app.schemas.mocks import (
    BehavioralSummary,
    ChapterFocusItem,
    MockGenerateRequest,
    MockGenerateResponse,
    MockQuestionDiagnostic,
    MockQuestionItem,
    MockSubmitRequest,
    MockSubmitResponse,
    ProgressReport,
    SubjectProgress,
)
from app.services.analytics import (
    INITIAL_MASTERY,
    classify_behavior_tag,
    classify_mastery_tier,
    compute_ema_mastery,
)

router = APIRouter(prefix="/mocks", tags=["Mock Tests"])

SUBJECT_ORDER = {"Physics": 0, "Chemistry": 1, "Mathematics": 2}


def compute_realistic_duration_minutes(question_count: int, requested_duration: int | None) -> int:
    """Scale duration realistically at JEE Main pace (2.4 mins/Q: 25Q=60m, 50Q=120m, 75Q=180m)."""
    if requested_duration is not None:
        return requested_duration
    return max(5, round(question_count * 2.4))


def _split_mcq_numerical_counts(total_per_subject: int) -> tuple[int, int]:
    """Return (mcq_count, numerical_count) per JEE Main pattern (20 MCQ + 5 Numerical for 25)."""
    if total_per_subject <= 1:
        return (total_per_subject, 0)
    num_count = min(5, max(1, total_per_subject // 5))
    mcq_count = total_per_subject - num_count
    return (mcq_count, num_count)


@router.post("/generate", response_model=MockGenerateResponse)
@router.post("/custom", response_model=MockGenerateResponse)
async def generate_mock_test(
    payload: MockGenerateRequest,
    db: AsyncSession = Depends(get_db),
) -> MockGenerateResponse:
    """Create a Standard or Custom Mock Test with realistic subject-wise duration."""
    unique_subjects = sorted(
        list(dict.fromkeys(payload.subjects)),
        key=lambda s: SUBJECT_ORDER.get(s, 99),
    )

    selected_rows = []
    for subj in unique_subjects:
        base_clauses = ["q.is_verified = TRUE", "q.exam_code = :exam_code", "q.subject = :subject"]
        base_params: dict[str, object] = {
            "exam_code": payload.exam_code.upper(),
            "subject": subj,
        }
        if payload.difficulty:
            base_clauses.append("q.difficulty = :difficulty")
            base_params["difficulty"] = payload.difficulty
        if payload.year is not None:
            base_clauses.append("q.year = :year")
            base_params["year"] = payload.year
        if payload.chapter:
            base_clauses.append("q.chapter = :chapter")
            base_params["chapter"] = payload.chapter

        if payload.include_ids is not None:
            if not payload.include_ids:
                continue
            base_clauses.append("q.id = ANY(:include_ids)")
            base_params["include_ids"] = [str(qid) for qid in payload.include_ids]
        elif payload.exclude_ids:
            base_clauses.append("NOT (q.id = ANY(:exclude_ids))")
            base_params["exclude_ids"] = [str(qid) for qid in payload.exclude_ids]
        elif payload.history_filter == "unattempted":
            base_params["user_id"] = str(payload.user_id)
            base_clauses.append(
                "NOT EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = :user_id)"
            )
        elif payload.history_filter == "attempted":
            base_params["user_id"] = str(payload.user_id)
            base_clauses.append(
                "EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = :user_id)"
            )
        elif payload.history_filter == "previously_wrong":
            base_params["user_id"] = str(payload.user_id)
            base_clauses.append(
                "EXISTS (SELECT 1 FROM question_attempts qa WHERE qa.question_id = q.id AND qa.user_id = :user_id AND qa.is_correct = FALSE)"
            )

        async def _fetch_section(q_type: str | None, limit_n: int) -> list:
            if limit_n <= 0:
                return []
            clauses = list(base_clauses)
            params = dict(base_params, limit=limit_n)
            if q_type:
                clauses.append("q.question_type = :question_type")
                params["question_type"] = q_type
            where_sql = f"WHERE {' AND '.join(clauses)}"
            return (
                await db.execute(
                    text(
                        f"""
                        SELECT
                            q.id, q.subject, q.chapter, q.topic, q.year, q.shift,
                            q.difficulty, q.question_type, q.expected_time_seconds,
                            q.marks_correct, q.marks_incorrect, q.content_latex,
                            q.options_json, q.image_url
                        FROM questions q
                        {where_sql}
                        ORDER BY RANDOM()
                        LIMIT :limit
                        """
                    ),
                    params,
                )
            ).mappings().all()

        if payload.question_type:
            selected_rows.extend(await _fetch_section(payload.question_type, payload.questions_per_subject))
        else:
            mcq_n, num_n = _split_mcq_numerical_counts(payload.questions_per_subject)
            selected_rows.extend(await _fetch_section("MCQ", mcq_n))
            selected_rows.extend(await _fetch_section("NUMERICAL", num_n))

    if not selected_rows:
        raise HTTPException(status_code=404, detail="No verified questions match the selected mock test filters.")

    duration_minutes = compute_realistic_duration_minutes(len(selected_rows), payload.duration_minutes)
    question_ids = [str(r["id"]) for r in selected_rows]
    subj_label = " + ".join(unique_subjects)
    title = (
        f"{payload.exam_code} Full Mock ({subj_label})"
        if payload.mode == "shift"
        else f"Custom Mock — {subj_label}"
    )

    mock_test_id = (
        await db.execute(
            text(
                """
                INSERT INTO mock_tests (
                    creator_id, exam_code, mode, title, duration_minutes, question_ids, config_json
                ) VALUES (
                    :creator_id, :exam_code, :mode, :title, :duration_minutes, :question_ids, CAST(:config_json AS jsonb)
                )
                RETURNING id
                """
            ),
            {
                "creator_id": str(payload.user_id),
                "exam_code": payload.exam_code.upper(),
                "mode": payload.mode,
                "title": title,
                "duration_minutes": duration_minutes,
                "question_ids": question_ids,
                "config_json": json.dumps(
                    {
                        "subjects": unique_subjects,
                        "questions_per_subject": payload.questions_per_subject,
                        "difficulty": payload.difficulty,
                        "question_type": payload.question_type,
                        "history_filter": payload.history_filter,
                    }
                ),
            },
        )
    ).scalar_one()

    max_score = sum(float(r["marks_correct"]) for r in selected_rows)
    attempt_row = (
        await db.execute(
            text(
                """
                INSERT INTO test_attempts (
                    user_id, mock_test_id, exam_code, mode, max_score, status, started_at
                ) VALUES (
                    :user_id, :mock_test_id, :exam_code, :mode, :max_score, 'in_progress', NOW()
                )
                RETURNING id, started_at
                """
            ),
            {
                "user_id": str(payload.user_id),
                "mock_test_id": str(mock_test_id),
                "exam_code": payload.exam_code.upper(),
                "mode": payload.mode,
                "max_score": max_score,
            },
        )
    ).mappings().one()

    await db.commit()

    return MockGenerateResponse(
        mock_test_id=mock_test_id,
        attempt_id=attempt_row["id"],
        title=title,
        mode=payload.mode,
        subjects=unique_subjects,
        duration_minutes=duration_minutes,
        started_at=attempt_row["started_at"],
        total_questions=len(selected_rows),
        questions=[MockQuestionItem(**r) for r in selected_rows],
    )


@router.post("/{attempt_id}/submit", response_model=MockSubmitResponse)
async def submit_mock_test(
    attempt_id: UUID,
    payload: MockSubmitRequest,
    db: AsyncSession = Depends(get_db),
) -> MockSubmitResponse:
    """Grade mock test, run deterministic behavioral diagnostics, and update topic_mastery."""
    attempt = (
        await db.execute(
            text(
                """
                SELECT ta.id, ta.user_id, ta.mock_test_id, ta.exam_code, ta.status,
                       mt.question_ids
                FROM test_attempts ta
                JOIN mock_tests mt ON mt.id = ta.mock_test_id
                WHERE ta.id = :attempt_id
                """
            ),
            {"attempt_id": str(attempt_id)},
        )
    ).mappings().first()

    if attempt is None:
        raise HTTPException(status_code=404, detail="Mock test attempt not found")
    if attempt["status"] == "submitted":
        raise HTTPException(status_code=409, detail="Mock test attempt already submitted")

    q_ids = [str(qid) for qid in attempt["question_ids"]]
    q_rows = (
        await db.execute(
            text(
                """
                SELECT id, exam_code, subject, chapter, topic, year, difficulty,
                       question_type, expected_time_seconds, marks_correct, marks_incorrect,
                       content_latex, options_json, image_url, correct_answer, solution_latex
                FROM questions
                WHERE id = ANY(:q_ids)
                """
            ),
            {"q_ids": q_ids},
        )
    ).mappings().all()
    q_by_id = {str(r["id"]): r for r in q_rows}
    ans_by_id = {str(a.question_id): a for a in payload.answers}

    score = 0.0
    max_score = 0.0
    correct_count = 0
    incorrect_count = 0
    skipped_count = 0

    summary = BehavioralSummary()
    diagnostics: list[MockQuestionDiagnostic] = []
    attempted_outcomes: list[bool] = []

    # Pre-fetch existing topic_mastery in 1 query (avoids N+1 round-trips)
    existing_tm_rows = (
        await db.execute(
            text(
                """
                SELECT exam_code, subject, chapter, topic,
                       attempts_count, correct_count, avg_time_seconds, mastery_score
                FROM topic_mastery
                WHERE user_id = :user_id AND exam_code = :exam_code
                """
            ),
            {"user_id": str(attempt["user_id"]), "exam_code": attempt["exam_code"]},
        )
    ).mappings().all()
    tm_state: dict[tuple[str, str, str, str], dict[str, float]] = {
        (r["exam_code"], r["subject"], r["chapter"], r["topic"]): {
            "attempts_count": int(r["attempts_count"]),
            "correct_count": int(r["correct_count"]),
            "avg_time_seconds": float(r["avg_time_seconds"]),
            "mastery_score": float(r["mastery_score"]),
        }
        for r in existing_tm_rows
    }
    topic_mastery_cache: dict[tuple[str, str, str], float] = {}
    qa_batch: list[dict[str, object]] = []
    tm_upsert_batch: dict[tuple[str, str, str, str], dict[str, object]] = {}

    for qid in q_ids:
        q = q_by_id.get(qid)
        if q is None:
            continue
        max_score += float(q["marks_correct"])
        sub = ans_by_id.get(qid)
        selected = (sub.selected_answer or "").strip() if sub else ""
        t_spent = sub.time_spent_seconds if sub else 0

        if not selected:
            skipped_count += 1
            summary.skipped += 1
            diagnostics.append(
                MockQuestionDiagnostic(
                    question_id=q["id"],
                    subject=q["subject"],
                    chapter=q["chapter"],
                    topic=q["topic"],
                    year=q["year"],
                    difficulty=q["difficulty"],
                    question_type=q["question_type"],
                    content_latex=q["content_latex"],
                    options_json=q["options_json"],
                    image_url=q["image_url"],
                    selected_answer=None,
                    correct_answer=q["correct_answer"],
                    is_correct=None,
                    marks_awarded=0.0,
                    time_spent_seconds=t_spent,
                    expected_time_seconds=q["expected_time_seconds"],
                    behavior_tag=None,
                    solution_latex=q["solution_latex"],
                )
            )
            continue

        is_correct = _check_answer(q["question_type"], selected, q["correct_answer"])
        attempted_outcomes.append(is_correct)
        marks = float(q["marks_correct"]) if is_correct else float(q["marks_incorrect"])
        score += marks
        if is_correct:
            correct_count += 1
        else:
            incorrect_count += 1

        b_tag = classify_behavior_tag(is_correct, t_spent, q["expected_time_seconds"])
        if b_tag == "Mastered":
            summary.mastered += 1
        elif b_tag == "Time Sink":
            summary.time_sink += 1
        elif b_tag == "Impulsive Guess":
            summary.impulsive_guess += 1
        elif b_tag == "Conceptual Trap":
            summary.conceptual_trap += 1

        qa_batch.append(
            {
                "user_id": str(attempt["user_id"]),
                "question_id": qid,
                "test_attempt_id": str(attempt_id),
                "selected_answer": selected,
                "is_correct": is_correct,
                "time_spent": t_spent,
                "behavior_tag": b_tag,
            }
        )

        # Update topic_mastery in-memory, then batch-upsert
        tm_tuple = (q["exam_code"], q["subject"], q["chapter"], q["topic"])
        cur_tm = tm_state.get(tm_tuple)
        old_m = cur_tm["mastery_score"] if cur_tm else INITIAL_MASTERY
        old_att = int(cur_tm["attempts_count"]) if cur_tm else 0
        old_cor = int(cur_tm["correct_count"]) if cur_tm else 0
        old_avg = cur_tm["avg_time_seconds"] if cur_tm else 0.0

        new_att = old_att + 1
        new_cor = old_cor + (1 if is_correct else 0)
        new_avg = ((old_avg * old_att) + t_spent) / new_att
        new_m = compute_ema_mastery(old_m, is_correct, t_spent, q["expected_time_seconds"])

        tm_state[tm_tuple] = {
            "attempts_count": new_att,
            "correct_count": new_cor,
            "avg_time_seconds": round(new_avg, 2),
            "mastery_score": new_m,
        }
        topic_mastery_cache[(q["subject"], q["chapter"], q["topic"])] = new_m
        tm_upsert_batch[tm_tuple] = {
            "user_id": str(attempt["user_id"]),
            "exam_code": q["exam_code"],
            "subject": q["subject"],
            "chapter": q["chapter"],
            "topic": q["topic"],
            "attempts_count": new_att,
            "correct_count": new_cor,
            "avg_time_seconds": round(new_avg, 2),
            "mastery_score": new_m,
        }

        diagnostics.append(
            MockQuestionDiagnostic(
                question_id=q["id"],
                subject=q["subject"],
                chapter=q["chapter"],
                topic=q["topic"],
                year=q["year"],
                difficulty=q["difficulty"],
                question_type=q["question_type"],
                content_latex=q["content_latex"],
                options_json=q["options_json"],
                image_url=q["image_url"],
                selected_answer=selected,
                correct_answer=q["correct_answer"],
                is_correct=is_correct,
                marks_awarded=marks,
                time_spent_seconds=t_spent,
                expected_time_seconds=q["expected_time_seconds"],
                behavior_tag=b_tag,
                solution_latex=q["solution_latex"],
            )
        )

    if qa_batch:
        await db.execute(
            text(
                """
                INSERT INTO question_attempts (
                    user_id, question_id, test_attempt_id, mode,
                    selected_answer, is_correct, time_spent_seconds, behavior_tag
                ) VALUES (
                    :user_id, :question_id, :test_attempt_id, 'mock',
                    :selected_answer, :is_correct, :time_spent, :behavior_tag
                )
                """
            ),
            qa_batch,
        )
    if tm_upsert_batch:
        await db.execute(
            text(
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
            ),
            list(tm_upsert_batch.values()),
        )

    total_attempted = correct_count + incorrect_count
    accuracy = round((correct_count / total_attempted) * 100, 2) if total_attempted > 0 else 0.0

    # Stamina Drop: final-third accuracy drops > 20% vs first-third
    if len(attempted_outcomes) >= 3:
        third = max(1, len(attempted_outcomes) // 3)
        first_acc = sum(1 for x in attempted_outcomes[:third] if x) / third
        final_acc = sum(1 for x in attempted_outcomes[-third:] if x) / len(attempted_outcomes[-third:])
        summary.first_third_accuracy = round(first_acc * 100, 1)
        summary.final_third_accuracy = round(final_acc * 100, 1)
        summary.stamina_drop = (first_acc - final_acc) > 0.20

    submitted_at = (
        await db.execute(
            text(
                """
                UPDATE test_attempts
                SET score = :score,
                    max_score = :max_score,
                    accuracy = :accuracy,
                    total_time_seconds = :total_time,
                    stamina_drop = :stamina_drop,
                    first_third_accuracy = :first_acc,
                    final_third_accuracy = :final_acc,
                    status = 'submitted',
                    submitted_at = NOW()
                WHERE id = :attempt_id
                RETURNING submitted_at
                """
            ),
            {
                "attempt_id": str(attempt_id),
                "score": score,
                "max_score": max_score,
                "accuracy": accuracy,
                "total_time": payload.total_time_seconds,
                "stamina_drop": summary.stamina_drop,
                "first_acc": summary.first_third_accuracy,
                "final_acc": summary.final_third_accuracy,
            },
        )
    ).scalar_one()

    await db.commit()

    # Build Student Progress Report (subject breakdown + weak chapters/topics + action plan)
    subj_stats: dict[str, dict[str, float]] = {}
    topic_stats: dict[tuple[str, str, str], dict[str, object]] = {}

    for d in diagnostics:
        s_entry = subj_stats.setdefault(
            d.subject,
            {"total": 0, "correct": 0, "incorrect": 0, "skipped": 0, "score": 0.0, "time": 0},
        )
        s_entry["total"] += 1
        s_entry["score"] += d.marks_awarded
        s_entry["time"] += d.time_spent_seconds
        if d.is_correct is True:
            s_entry["correct"] += 1
        elif d.is_correct is False:
            s_entry["incorrect"] += 1
        else:
            s_entry["skipped"] += 1

        if d.is_correct is not None:
            t_key = (d.subject, d.chapter, d.topic)
            t_entry = topic_stats.setdefault(
                t_key,
                {"attempts": 0, "correct": 0, "time": 0, "expected": d.expected_time_seconds, "tags": []},
            )
            t_entry["attempts"] = int(t_entry["attempts"]) + 1
            t_entry["correct"] = int(t_entry["correct"]) + (1 if d.is_correct else 0)
            t_entry["time"] = int(t_entry["time"]) + d.time_spent_seconds
            if d.behavior_tag:
                list(t_entry["tags"]).append(d.behavior_tag)
                t_entry["tags"] = list(t_entry["tags"]) + [d.behavior_tag]

    subject_breakdown = [
        SubjectProgress(
            subject=subj,
            total=int(st["total"]),
            correct=int(st["correct"]),
            incorrect=int(st["incorrect"]),
            skipped=int(st["skipped"]),
            score=round(float(st["score"]), 2),
            accuracy=round((st["correct"] / (st["correct"] + st["incorrect"])) * 100, 1)
            if (st["correct"] + st["incorrect"]) > 0
            else 0.0,
            avg_time_seconds=round(st["time"] / st["total"], 1) if st["total"] > 0 else 0.0,
        )
        for subj, st in sorted(subj_stats.items(), key=lambda kv: SUBJECT_ORDER.get(kv[0], 99))
    ]

    weak_areas: list[ChapterFocusItem] = []
    for (subj, chap, top), tst in topic_stats.items():
        att_n = int(tst["attempts"])
        cor_n = int(tst["correct"])
        acc_pct = round((cor_n / att_n) * 100, 1) if att_n > 0 else 0.0
        avg_t = round(int(tst["time"]) / att_n, 1) if att_n > 0 else 0.0
        exp_t = int(tst["expected"])
        m_score = topic_mastery_cache.get((subj, chap, top), INITIAL_MASTERY)
        m_tier = classify_mastery_tier(m_score)
        tags_set = set(tst["tags"])

        if cor_n < att_n or avg_t > exp_t * 1.5 or m_score < 0.60:
            if "Conceptual Trap" in tags_set:
                rec = "Conceptual Trap (>120s wrong) — Revise core theory & add to Doubt Queue."
            elif "Impulsive Guess" in tags_set:
                rec = "Impulsive Guess (<15s wrong) — Avoid rushing; verify formula before marking."
            elif "Time Sink" in tags_set or avg_t > exp_t * 1.5:
                rec = f"Speed bottleneck ({avg_t}s avg vs {exp_t}s target) — Practice timed PYQ drills."
            else:
                rec = "Accuracy below target — Re-attempt missed PYQs from this chapter."

            weak_areas.append(
                ChapterFocusItem(
                    subject=subj,
                    chapter=chap,
                    topic=top,
                    attempts=att_n,
                    correct=cor_n,
                    accuracy=acc_pct,
                    avg_time_seconds=avg_t,
                    mastery_score=round(m_score, 3),
                    mastery_tier=m_tier,
                    recommendation=rec,
                )
            )

    weak_areas.sort(key=lambda x: (x.accuracy, x.mastery_score))

    action_plan: list[str] = []
    if summary.impulsive_guess > 0:
        action_plan.append(
            f"Cut negative marking: {summary.impulsive_guess} question(s) were Impulsive Guesses (<15s). Skip uncertain items instead of guessing."
        )
    if summary.conceptual_trap > 0:
        action_plan.append(
            f"Fix conceptual bottlenecks: {summary.conceptual_trap} Conceptual Trap(s) (>120s wrong). Add them to your Doubt Queue and run Mistake Replay."
        )
    if summary.time_sink > 0:
        action_plan.append(
            f"Improve solving speed: {summary.time_sink} Time Sink(s) took >2x expected time. Drill formula shortcuts in Practice."
        )
    if summary.stamina_drop:
        action_plan.append(
            f"Stamina Drop detected: accuracy fell from {summary.first_third_accuracy}% (start) to {summary.final_third_accuracy}% (end). Practice full-length timed sittings."
        )
    if subject_breakdown:
        weakest_subj = min(subject_breakdown, key=lambda s: s.accuracy)
        if weakest_subj.accuracy < 75.0:
            action_plan.append(
                f"Priority subject: {weakest_subj.subject} ({weakest_subj.accuracy}% accuracy). Focus your next custom practice session here."
            )
    if not action_plan:
        action_plan.append("Strong performance across all sections! Increase difficulty to Advanced PYQs to push higher.")

    return MockSubmitResponse(
        attempt_id=attempt_id,
        mock_test_id=attempt["mock_test_id"],
        score=score,
        max_score=max_score,
        accuracy=accuracy,
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        skipped_count=skipped_count,
        total_time_seconds=payload.total_time_seconds,
        submitted_at=submitted_at,
        diagnostics=summary,
        progress_report=ProgressReport(
            subject_breakdown=subject_breakdown,
            weak_areas=weak_areas[:10],
            action_plan=action_plan,
        ),
        questions=diagnostics,
    )


@router.post("/{attempt_id}/mistake-replay", response_model=MockGenerateResponse)
async def create_mistake_replay(
    attempt_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> MockGenerateResponse:
    """Build a 1-click Mistake Replay mini-test from Impulsive Guess & Conceptual Trap errors."""
    attempt = (
        await db.execute(
            text("SELECT user_id, exam_code FROM test_attempts WHERE id = :attempt_id"),
            {"attempt_id": str(attempt_id)},
        )
    ).mappings().first()
    if attempt is None:
        raise HTTPException(status_code=404, detail="Mock test attempt not found")

    rows = (
        await db.execute(
            text(
                """
                SELECT DISTINCT ON (q.id)
                    q.id, q.subject, q.chapter, q.topic, q.year, q.shift,
                    q.difficulty, q.question_type, q.expected_time_seconds,
                    q.marks_correct, q.marks_incorrect, q.content_latex,
                    q.options_json, q.image_url
                FROM question_attempts qa
                JOIN questions q ON q.id = qa.question_id
                WHERE qa.test_attempt_id = :attempt_id
                  AND qa.is_correct = FALSE
                LIMIT 15
                """
            ),
            {"attempt_id": str(attempt_id)},
        )
    ).mappings().all()

    if not rows:
        raise HTTPException(status_code=404, detail="No incorrect questions found for Mistake Replay.")

    q_ids = [str(r["id"]) for r in rows]
    subjects = list(dict.fromkeys(r["subject"] for r in rows))
    duration_minutes = max(15, len(rows) * 2)
    title = f"Mistake Replay ({len(rows)} Questions)"

    mock_test_id = (
        await db.execute(
            text(
                """
                INSERT INTO mock_tests (
                    creator_id, exam_code, mode, title, duration_minutes, question_ids, config_json
                ) VALUES (
                    :creator_id, :exam_code, 'mistake_replay', :title, :duration, :q_ids, '{}'::jsonb
                )
                RETURNING id
                """
            ),
            {
                "creator_id": str(attempt["user_id"]),
                "exam_code": attempt["exam_code"],
                "title": title,
                "duration": duration_minutes,
                "q_ids": q_ids,
            },
        )
    ).scalar_one()

    max_score = sum(float(r["marks_correct"]) for r in rows)
    new_attempt = (
        await db.execute(
            text(
                """
                INSERT INTO test_attempts (
                    user_id, mock_test_id, exam_code, mode, max_score, status, started_at
                ) VALUES (
                    :user_id, :mock_test_id, :exam_code, 'mistake_replay', :max_score, 'in_progress', NOW()
                )
                RETURNING id, started_at
                """
            ),
            {
                "user_id": str(attempt["user_id"]),
                "mock_test_id": str(mock_test_id),
                "exam_code": attempt["exam_code"],
                "max_score": max_score,
            },
        )
    ).mappings().one()
    await db.commit()

    return MockGenerateResponse(
        mock_test_id=mock_test_id,
        attempt_id=new_attempt["id"],
        title=title,
        mode="mistake_replay",
        subjects=subjects,
        duration_minutes=duration_minutes,
        started_at=new_attempt["started_at"],
        total_questions=len(rows),
        questions=[MockQuestionItem(**r) for r in rows],
    )
