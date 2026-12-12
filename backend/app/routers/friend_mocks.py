"""Friend Mock endpoints: room creation, Gmail collaboration invites, host start, individual submit & comparison."""

from __future__ import annotations

import json
import secrets
from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.routers.auth import get_current_user
from app.routers.mocks import (
    SUBJECT_ORDER,
    _split_mcq_numerical_counts,
    compute_realistic_duration_minutes,
)
from app.routers.pyqs import _check_answer
from app.schemas.auth import UserProfile
from app.schemas.friend_mocks import (
    CreateFriendMockRequest,
    FriendMockOverviewResponse,
    FriendMockRoomDetail,
    FriendMockResultsResponse,
    FriendMockSubmitRequest,
    InviteRecord,
    LeaderboardEntry,
    ParticipantStatus,
    PeerComparisonItem,
    RoomSummary,
    StudentComparisonReport,
    SubjectComparisonItem,
    SubjectScoreSummary,
)
from app.schemas.mocks import MockQuestionItem
from app.services.mailer import send_friend_mock_invite_email

router = APIRouter(prefix="/friend-mocks", tags=["Friend Mocks"])


def _build_invite_url(token: str) -> str:
    base = get_settings().FRONTEND_BASE_URL.rstrip("/")
    return f"{base}/friend-mock?invite={token}"


async def _pick_shared_questions(
    db: AsyncSession,
    subject: str,
    question_count: int,
) -> List[UUID]:
    """Select verified JEE questions in Physics -> Chemistry -> Mathematics order with Section A (MCQ) + Section B (Numerical)."""
    subj = subject.strip()
    subjects = [subj] if subj in {"Physics", "Chemistry", "Mathematics"} else ["Physics", "Chemistry", "Mathematics"]
    per_subj = max(1, question_count // len(subjects))
    rem = question_count - per_subj * len(subjects)

    picked: List[UUID] = []
    for idx, s_name in enumerate(subjects):
        take = per_subj + (1 if idx < rem else 0)
        mcq_target, num_target = _split_mcq_numerical_counts(take)

        if mcq_target > 0:
            mcq_rows = (
                await db.execute(
                    text(
                        """
                        SELECT id
                        FROM questions
                        WHERE subject = :subject
                          AND question_type = 'MCQ'
                          AND correct_answer IS NOT NULL
                          AND BTRIM(correct_answer) <> ''
                          AND options_json IS NOT NULL
                          AND content_latex NOT ILIKE '%tcsion.com%'
                          AND content_latex NOT ILIKE '%aglasem%'
                        ORDER BY RANDOM()
                        LIMIT :lim
                        """
                    ),
                    {"subject": s_name, "lim": mcq_target},
                )
            ).scalars().all()
            picked.extend(mcq_rows)

        if num_target > 0:
            num_rows = (
                await db.execute(
                    text(
                        """
                        SELECT id
                        FROM questions
                        WHERE subject = :subject
                          AND question_type = 'NUMERICAL'
                          AND correct_answer IS NOT NULL
                          AND BTRIM(correct_answer) <> ''
                          AND content_latex NOT ILIKE '%tcsion.com%'
                          AND content_latex NOT ILIKE '%aglasem%'
                        ORDER BY RANDOM()
                        LIMIT :lim
                        """
                    ),
                    {"subject": s_name, "lim": num_target},
                )
            ).scalars().all()
            picked.extend(num_rows)

    if not picked:
        raise HTTPException(status_code=404, detail="No verified questions available for Friend Mock")
    return picked


async def _fetch_room_summary(
    db: AsyncSession,
    room_id: UUID,
    current_user_id: UUID,
) -> RoomSummary:
    row = (
        await db.execute(
            text(
                """
                SELECT
                    r.id,
                    r.room_code,
                    r.title,
                    COALESCE(r.subject, 'All') AS subject,
                    r.question_count,
                    r.duration_minutes,
                    r.status,
                    r.host_user_id,
                    r.starts_at,
                    r.created_at,
                    COALESCE(u.username, 'Host') AS host_username,
                    (SELECT COUNT(*) FROM sprint_participants sp WHERE sp.room_id = r.id) AS participant_count,
                    (SELECT COUNT(*) FROM sprint_participants sp WHERE sp.room_id = r.id AND sp.status = 'submitted') AS submitted_count,
                    COALESCE(
                        (SELECT sp.status FROM sprint_participants sp WHERE sp.room_id = r.id AND sp.user_id = :uid LIMIT 1),
                        'invited'
                    ) AS my_status
                FROM sprint_rooms r
                LEFT JOIN app_users u ON u.id = r.host_user_id
                WHERE r.id = :rid
                """
            ),
            {"rid": room_id, "uid": current_user_id},
        )
    ).mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Friend Mock room not found")
    return RoomSummary(
        id=row["id"],
        room_code=str(row["room_code"]),
        title=str(row["title"]),
        subject=str(row["subject"]),
        question_count=int(row["question_count"]),
        duration_minutes=int(row["duration_minutes"]),
        status=str(row["status"]),
        host_user_id=row["host_user_id"],
        host_username=str(row["host_username"]),
        is_host=(row["host_user_id"] == current_user_id),
        my_status=str(row["my_status"]),
        participant_count=int(row["participant_count"]),
        submitted_count=int(row["submitted_count"]),
        starts_at=row["starts_at"],
        created_at=row["created_at"],
    )


async def _load_room_questions(db: AsyncSession, question_ids: List[UUID]) -> List[MockQuestionItem]:
    if not question_ids:
        return []
    rows = (
        await db.execute(
            text(
                """
                SELECT id, subject, chapter, topic, year, shift, difficulty,
                       question_type, expected_time_seconds, marks_correct,
                       marks_incorrect, content_latex, options_json, image_url
                FROM questions
                WHERE id = ANY(:qids)
                """
            ),
            {"qids": question_ids},
        )
    ).mappings().all()

    by_id = {row["id"]: row for row in rows}
    ordered = [by_id[qid] for qid in question_ids if qid in by_id]
    ordered.sort(
        key=lambda r: (
            SUBJECT_ORDER.get(str(r["subject"]), 99),
            1 if str(r["question_type"]).upper() == "NUMERICAL" else 0,
        )
    )

    items: List[MockQuestionItem] = []
    for row in ordered:
        opts = row["options_json"]
        if isinstance(opts, str):
            try:
                opts = json.loads(opts)
            except Exception:
                opts = None
        q_type = "NUMERICAL" if str(row["question_type"]).upper() == "NUMERICAL" else "MCQ"
        items.append(
            MockQuestionItem(
                id=row["id"],
                subject=str(row["subject"]),
                chapter=str(row["chapter"]),
                topic=str(row["topic"] or ""),
                year=row["year"],
                shift=row["shift"],
                difficulty=str(row["difficulty"] or "Intermediate"),
                question_type=q_type,
                expected_time_seconds=int(row["expected_time_seconds"] or 120),
                marks_correct=float(row["marks_correct"] or 4.0),
                marks_incorrect=float(row["marks_incorrect"] or -1.0),
                content_latex=str(row["content_latex"] or ""),
                options_json=opts if isinstance(opts, dict) else None,
                image_url=row["image_url"],
            )
        )
    return items


@router.get("/overview", response_model=FriendMockOverviewResponse)
async def get_friend_mock_overview(
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockOverviewResponse:
    """List pending incoming Gmail invites and all Friend Mock rooms the student belongs to."""
    invite_rows = (
        await db.execute(
            text(
                """
                SELECT
                    i.id, i.room_id, i.invitee_email, i.invite_token, i.status, i.sent_at,
                    r.title AS room_title, COALESCE(r.subject, 'All') AS subject,
                    r.question_count, r.duration_minutes,
                    COALESCE(u.username, 'Friend') AS inviter_username
                FROM friend_mock_invites i
                JOIN sprint_rooms r ON r.id = i.room_id
                LEFT JOIN app_users u ON u.id = i.inviter_user_id
                WHERE LOWER(i.invitee_email) = LOWER(:email)
                  AND i.status = 'pending'
                ORDER BY i.sent_at DESC
                """
            ),
            {"email": current_user.email},
        )
    ).mappings().all()

    incoming_invites = [
        InviteRecord(
            id=row["id"],
            room_id=row["room_id"],
            room_title=str(row["room_title"]),
            subject=str(row["subject"]),
            question_count=int(row["question_count"]),
            duration_minutes=int(row["duration_minutes"]),
            inviter_username=str(row["inviter_username"]),
            invitee_email=str(row["invitee_email"]),
            invite_token=str(row["invite_token"]),
            invite_url=_build_invite_url(str(row["invite_token"])),
            status=str(row["status"]),
            sent_at=row["sent_at"],
        )
        for row in invite_rows
    ]

    room_ids = (
        await db.execute(
            text(
                """
                SELECT DISTINCT r.id, r.created_at
                FROM sprint_rooms r
                LEFT JOIN sprint_participants sp ON sp.room_id = r.id
                WHERE r.host_user_id = :uid OR sp.user_id = :uid
                ORDER BY r.created_at DESC
                """
            ),
            {"uid": current_user.user_id},
        )
    ).scalars().all()

    rooms = [await _fetch_room_summary(db, rid, current_user.user_id) for rid in room_ids]
    return FriendMockOverviewResponse(incoming_invites=incoming_invites, rooms=rooms)


@router.post("/rooms", response_model=FriendMockRoomDetail, status_code=201)
async def create_friend_mock_room(
    payload: CreateFriendMockRequest,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockRoomDetail:
    """Create a Friend Mock room with shared questions and email GitHub-style invite links."""
    question_ids = await _pick_shared_questions(db, payload.subject, payload.question_count)
    actual_count = len(question_ids)
    duration = compute_realistic_duration_minutes(actual_count, payload.duration_minutes)
    duration = max(5, min(180, duration))
    room_code = secrets.token_hex(3).upper()

    room_row = (
        await db.execute(
            text(
                """
                INSERT INTO sprint_rooms (
                    room_code, host_user_id, exam_code, duration_minutes,
                    question_ids, status, title, subject, question_count, mock_mode
                )
                VALUES (
                    :room_code, :host_uid, 'JEE_MAIN', :duration,
                    :qids, 'lobby', :title, :subject, :qcount, 'friend'
                )
                RETURNING id
                """
            ),
            {
                "room_code": room_code,
                "host_uid": current_user.user_id,
                "duration": duration,
                "qids": question_ids,
                "title": payload.title.strip(),
                "subject": payload.subject.strip(),
                "qcount": actual_count,
            },
        )
    ).mappings().first()
    room_id: UUID = room_row["id"]

    # Add host as joined participant
    await db.execute(
        text(
            """
            INSERT INTO sprint_participants (room_id, user_id, username, email, status)
            VALUES (:rid, :uid, :uname, :email, 'joined')
            ON CONFLICT (room_id, user_id) DO NOTHING
            """
        ),
        {
            "rid": room_id,
            "uid": current_user.user_id,
            "uname": current_user.username,
            "email": current_user.email,
        },
    )

    unique_emails = list(
        dict.fromkeys(
            e.strip().lower()
            for e in payload.invitee_emails
            if e.strip().lower() != current_user.email.lower()
        )
    )

    created_invites: List[InviteRecord] = []
    for friend_email in unique_emails:
        token = secrets.token_urlsafe(18)
        inv_row = (
            await db.execute(
                text(
                    """
                    INSERT INTO friend_mock_invites (
                        room_id, inviter_user_id, invitee_email, invite_token, status
                    )
                    VALUES (:rid, :host_uid, :invitee, :token, 'pending')
                    ON CONFLICT (room_id, invitee_email) DO UPDATE
                    SET invite_token = EXCLUDED.invite_token,
                        status = 'pending',
                        sent_at = NOW()
                    RETURNING id, sent_at
                    """
                ),
                {
                    "rid": room_id,
                    "host_uid": current_user.user_id,
                    "invitee": friend_email,
                    "token": token,
                },
            )
        ).mappings().first()

        invite_url = _build_invite_url(token)
        delivered = await send_friend_mock_invite_email(
            to_email=friend_email,
            inviter_username=current_user.username,
            room_title=payload.title.strip(),
            subject_label=payload.subject.strip(),
            question_count=actual_count,
            duration_minutes=duration,
            invite_url=invite_url,
        )
        created_invites.append(
            InviteRecord(
                id=inv_row["id"],
                room_id=room_id,
                room_title=payload.title.strip(),
                subject=payload.subject.strip(),
                question_count=actual_count,
                duration_minutes=duration,
                inviter_username=current_user.username,
                invitee_email=friend_email,
                invite_token=token,
                invite_url=invite_url,
                status="pending",
                email_delivered=delivered,
                sent_at=inv_row["sent_at"],
            )
        )

    await db.commit()
    detail = await get_friend_mock_room(room_id, current_user, db)
    detail.invites = created_invites or detail.invites
    return detail


@router.post("/invites/{token}/accept")
async def accept_friend_mock_invite(
    token: str,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, str]:
    """Accept an email collaboration invite and join the Friend Mock lobby."""
    inv = (
        await db.execute(
            text(
                """
                SELECT id, room_id, invitee_email, status
                FROM friend_mock_invites
                WHERE invite_token = :token
                """
            ),
            {"token": token},
        )
    ).mappings().first()

    if not inv:
        raise HTTPException(status_code=404, detail="Invitation link is invalid or expired.")

    room_status = (
        await db.execute(
            text("SELECT status FROM sprint_rooms WHERE id = :rid"),
            {"rid": inv["room_id"]},
        )
    ).scalar()

    await db.execute(
        text(
            """
            UPDATE friend_mock_invites
            SET status = 'accepted', responded_at = NOW()
            WHERE id = :iid
            """
        ),
        {"iid": inv["id"]},
    )

    p_status = "in_progress" if room_status == "active" else "joined"
    await db.execute(
        text(
            """
            INSERT INTO sprint_participants (room_id, user_id, username, email, status)
            VALUES (:rid, :uid, :uname, :email, :st)
            ON CONFLICT (room_id, user_id) DO UPDATE
            SET username = EXCLUDED.username,
                email = EXCLUDED.email
            """
        ),
        {
            "rid": inv["room_id"],
            "uid": current_user.user_id,
            "uname": current_user.username,
            "email": current_user.email,
            "st": p_status,
        },
    )
    await db.commit()
    return {"room_id": str(inv["room_id"]), "status": "accepted"}


@router.post("/invites/{token}/decline")
async def decline_friend_mock_invite(
    token: str,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Dict[str, str]:
    await db.execute(
        text(
            """
            UPDATE friend_mock_invites
            SET status = 'declined', responded_at = NOW()
            WHERE invite_token = :token AND LOWER(invitee_email) = LOWER(:email)
            """
        ),
        {"token": token, "email": current_user.email},
    )
    await db.commit()
    return {"status": "declined"}


@router.get("/rooms/{room_id}", response_model=FriendMockRoomDetail)
async def get_friend_mock_room(
    room_id: UUID,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockRoomDetail:
    """Return room state, participant statuses, invites, and questions (once started)."""
    room_row = (
        await db.execute(
            text("SELECT id, host_user_id, question_ids, status FROM sprint_rooms WHERE id = :rid"),
            {"rid": room_id},
        )
    ).mappings().first()
    if not room_row:
        raise HTTPException(status_code=404, detail="Friend Mock room not found")

    summary = await _fetch_room_summary(db, room_id, current_user.user_id)

    p_rows = (
        await db.execute(
            text(
                """
                SELECT user_id, username, email, status, score, accuracy,
                       total_time_seconds, correct_count, wrong_count, unattempted_count, submitted_at
                FROM sprint_participants
                WHERE room_id = :rid
                ORDER BY joined_at ASC
                """
            ),
            {"rid": room_id},
        )
    ).mappings().all()

    participants = [
        ParticipantStatus(
            user_id=r["user_id"],
            username=str(r["username"]),
            email=str(r["email"]),
            is_host=(r["user_id"] == room_row["host_user_id"]),
            status=str(r["status"]),
            score=float(r["score"] or 0),
            accuracy=float(r["accuracy"] or 0),
            total_time_seconds=int(r["total_time_seconds"] or 0),
            correct_count=int(r["correct_count"] or 0),
            wrong_count=int(r["wrong_count"] or 0),
            unattempted_count=int(r["unattempted_count"] or 0),
            submitted_at=r["submitted_at"],
        )
        for r in p_rows
    ]

    inv_rows = (
        await db.execute(
            text(
                """
                SELECT id, invitee_email, invite_token, status, sent_at
                FROM friend_mock_invites
                WHERE room_id = :rid
                ORDER BY sent_at ASC
                """
            ),
            {"rid": room_id},
        )
    ).mappings().all()

    invites = [
        InviteRecord(
            id=r["id"],
            room_id=room_id,
            room_title=summary.title,
            subject=summary.subject,
            question_count=summary.question_count,
            duration_minutes=summary.duration_minutes,
            inviter_username=summary.host_username,
            invitee_email=str(r["invitee_email"]),
            invite_token=str(r["invite_token"]),
            invite_url=_build_invite_url(str(r["invite_token"])),
            status=str(r["status"]),
            sent_at=r["sent_at"],
        )
        for r in inv_rows
    ]

    questions: List[MockQuestionItem] = []
    if summary.status in {"active", "completed"}:
        questions = await _load_room_questions(db, list(room_row["question_ids"] or []))

    return FriendMockRoomDetail(
        room=summary,
        participants=participants,
        invites=invites,
        questions=questions,
    )


@router.post("/rooms/{room_id}/start", response_model=FriendMockRoomDetail)
async def start_friend_mock_room(
    room_id: UUID,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockRoomDetail:
    """Host-only action to start the shared Friend Mock test for all joined participants."""
    room = (
        await db.execute(
            text("SELECT id, host_user_id, status FROM sprint_rooms WHERE id = :rid"),
            {"rid": room_id},
        )
    ).mappings().first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    if room["host_user_id"] != current_user.user_id:
        raise HTTPException(status_code=403, detail="Only the host who created the invitation can start the test.")
    if room["status"] == "lobby":
        await db.execute(
            text("UPDATE sprint_rooms SET status = 'active', starts_at = NOW() WHERE id = :rid"),
            {"rid": room_id},
        )
        await db.execute(
            text("UPDATE sprint_participants SET status = 'in_progress' WHERE room_id = :rid AND status = 'joined'"),
            {"rid": room_id},
        )
        await db.commit()

    return await get_friend_mock_room(room_id, current_user, db)


@router.post("/rooms/{room_id}/submit", response_model=FriendMockResultsResponse)
async def submit_friend_mock_room(
    room_id: UUID,
    payload: FriendMockSubmitRequest,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockResultsResponse:
    """Grade and store one participant's individual submission; mark room completed once all finish."""
    room = (
        await db.execute(
            text("SELECT id, title, question_ids, status FROM sprint_rooms WHERE id = :rid"),
            {"rid": room_id},
        )
    ).mappings().first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")

    qids: List[UUID] = list(room["question_ids"] or [])
    q_rows = (
        await db.execute(
            text(
                """
                SELECT id, subject, question_type, correct_answer
                FROM questions
                WHERE id = ANY(:qids)
                """
            ),
            {"qids": qids},
        )
    ).mappings().all()
    q_by_id = {r["id"]: r for r in q_rows}

    ans_by_qid = {a.question_id: a for a in payload.answers}

    score = 0.0
    correct = 0
    wrong = 0
    unattempted = 0
    per_q_records = []

    for qid in qids:
        q = q_by_id.get(qid)
        if not q:
            continue
        ans = ans_by_qid.get(qid)
        selected = (ans.selected_answer or "").strip() if ans else ""
        t_spent = int(ans.time_spent_seconds) if ans else 0

        if not selected:
            unattempted += 1
            is_correct = False
        else:
            is_correct = _check_answer(selected, q["correct_answer"], q["question_type"])
            if is_correct:
                correct += 1
                score += 4.0
            else:
                wrong += 1
                if str(q["question_type"]).lower() in {"mcq", "single_choice", "multiple_choice"}:
                    score -= 1.0

        per_q_records.append(
            {
                "qid": qid,
                "selected": selected,
                "is_correct": is_correct,
                "t_spent": t_spent,
            }
        )

    attempted = correct + wrong
    accuracy = round((correct / attempted) * 100.0, 2) if attempted > 0 else 0.0

    # Create mock_tests + test_attempts + question_attempts so subject-wise breakdown works identically
    mock_row = (
        await db.execute(
            text(
                """
                INSERT INTO mock_tests (creator_id, exam_code, title, mode, duration_minutes, question_ids)
                VALUES (:uid, 'JEE_MAIN', :title, 'friend_sprint', 60, :qids)
                RETURNING id
                """
            ),
            {"uid": current_user.user_id, "title": str(room["title"]), "qids": qids},
        )
    ).mappings().first()

    attempt_row = (
        await db.execute(
            text(
                """
                INSERT INTO test_attempts (
                    mock_test_id, user_id, exam_code, mode, score, max_score,
                    accuracy, total_time_seconds, status, submitted_at
                )
                VALUES (:mid, :uid, 'JEE_MAIN', 'friend_sprint', :score, :max_score, :acc, :tsec, 'submitted', NOW())
                RETURNING id
                """
            ),
            {
                "mid": mock_row["id"],
                "uid": current_user.user_id,
                "score": score,
                "max_score": float(len(qids) * 4),
                "acc": accuracy,
                "tsec": payload.total_time_seconds,
            },
        )
    ).mappings().first()
    attempt_id: UUID = attempt_row["id"]

    for rec in per_q_records:
        await db.execute(
            text(
                """
                INSERT INTO question_attempts (
                    user_id, question_id, test_attempt_id, mode, selected_answer, is_correct, time_spent_seconds
                )
                VALUES (:uid, :qid, :aid, 'sprint', :sel, :isc, :tspent)
                """
            ),
            {
                "uid": current_user.user_id,
                "qid": rec["qid"],
                "aid": attempt_id,
                "sel": rec["selected"] or None,
                "isc": rec["is_correct"],
                "tspent": rec["t_spent"],
            },
        )

    await db.execute(
        text(
            """
            UPDATE sprint_participants
            SET status = 'submitted',
                score = :score,
                accuracy = :acc,
                total_time_seconds = :tsec,
                correct_count = :corr,
                wrong_count = :wrg,
                unattempted_count = :unatt,
                attempt_id = :aid,
                submitted_at = NOW()
            WHERE room_id = :rid AND user_id = :uid
            """
        ),
        {
            "score": score,
            "acc": accuracy,
            "tsec": payload.total_time_seconds,
            "corr": correct,
            "wrg": wrong,
            "unatt": unattempted,
            "aid": attempt_id,
            "rid": room_id,
            "uid": current_user.user_id,
        },
    )

    pending_cnt = (
        await db.execute(
            text(
                """
                SELECT COUNT(*)
                FROM sprint_participants
                WHERE room_id = :rid AND status <> 'submitted'
                """
            ),
            {"rid": room_id},
        )
    ).scalar()

    if int(pending_cnt or 0) == 0:
        await db.execute(
            text("UPDATE sprint_rooms SET status = 'completed', completed_at = NOW() WHERE id = :rid"),
            {"rid": room_id},
        )

    await db.commit()
    return await get_friend_mock_results(room_id, current_user, db)


@router.get("/rooms/{room_id}/results", response_model=FriendMockResultsResponse)
async def get_friend_mock_results(
    room_id: UUID,
    current_user: UserProfile = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> FriendMockResultsResponse:
    """Return Leaderboard and Student-vs-Peer Comparative Progress Report."""
    summary = await _fetch_room_summary(db, room_id, current_user.user_id)
    room_row = (
        await db.execute(
            text("SELECT host_user_id, question_ids FROM sprint_rooms WHERE id = :rid"),
            {"rid": room_id},
        )
    ).mappings().first()
    if not room_row:
        raise HTTPException(status_code=404, detail="Room not found")

    qids: List[UUID] = list(room_row["question_ids"] or [])
    max_score = float(len(qids) * 4)

    p_rows = (
        await db.execute(
            text(
                """
                SELECT user_id, username, status, score, accuracy, total_time_seconds,
                       correct_count, wrong_count, unattempted_count, attempt_id
                FROM sprint_participants
                WHERE room_id = :rid
                ORDER BY
                    CASE WHEN status = 'submitted' THEN 0 ELSE 1 END,
                    score DESC,
                    accuracy DESC,
                    total_time_seconds ASC
                """
            ),
            {"rid": room_id},
        )
    ).mappings().all()

    attempt_ids = [r["attempt_id"] for r in p_rows if r["attempt_id"] is not None]
    subj_map: Dict[UUID, List[SubjectScoreSummary]] = {}

    if attempt_ids:
        qa_rows = (
            await db.execute(
                text(
                    """
                    SELECT qa.test_attempt_id, q.subject, q.question_type,
                           qa.selected_answer, qa.is_correct
                    FROM question_attempts qa
                    JOIN questions q ON q.id = qa.question_id
                    WHERE qa.test_attempt_id = ANY(:aids)
                    """
                ),
                {"aids": attempt_ids},
            )
        ).mappings().all()

        grouped: Dict[UUID, Dict[str, Dict[str, float | int]]] = {}
        for qa in qa_rows:
            aid = qa["test_attempt_id"]
            subj = str(qa["subject"])
            bucket = grouped.setdefault(aid, {}).setdefault(
                subj, {"score": 0.0, "max": 0.0, "corr": 0, "wrg": 0, "unatt": 0}
            )
            bucket["max"] = float(bucket["max"]) + 4.0
            sel = (qa["selected_answer"] or "").strip()
            if not sel:
                bucket["unatt"] = int(bucket["unatt"]) + 1
            elif qa["is_correct"]:
                bucket["corr"] = int(bucket["corr"]) + 1
                bucket["score"] = float(bucket["score"]) + 4.0
            else:
                bucket["wrg"] = int(bucket["wrg"]) + 1
                if str(qa["question_type"]).lower() in {"mcq", "single_choice", "multiple_choice"}:
                    bucket["score"] = float(bucket["score"]) - 1.0

        for aid, subjs in grouped.items():
            items = []
            for s_name in sorted(subjs.keys(), key=lambda x: SUBJECT_ORDER.get(x, 99)):
                b = subjs[s_name]
                att = int(b["corr"]) + int(b["wrg"])
                acc = round((int(b["corr"]) / att) * 100.0, 2) if att > 0 else 0.0
                items.append(
                    SubjectScoreSummary(
                        subject=s_name,
                        score=float(b["score"]),
                        max_score=float(b["max"]),
                        accuracy=acc,
                        correct=int(b["corr"]),
                        wrong=int(b["wrg"]),
                        unattempted=int(b["unatt"]),
                    )
                )
            subj_map[aid] = items

    leaderboard: List[LeaderboardEntry] = []
    for idx, r in enumerate(p_rows, start=1):
        aid = r["attempt_id"]
        leaderboard.append(
            LeaderboardEntry(
                rank=idx,
                user_id=r["user_id"],
                username=str(r["username"]),
                is_host=(r["user_id"] == room_row["host_user_id"]),
                status=str(r["status"]),
                score=float(r["score"] or 0),
                max_score=max_score,
                accuracy=float(r["accuracy"] or 0),
                correct_count=int(r["correct_count"] or 0),
                wrong_count=int(r["wrong_count"] or 0),
                unattempted_count=int(r["unattempted_count"] or 0),
                total_time_seconds=int(r["total_time_seconds"] or 0),
                subject_breakdown=subj_map.get(aid, []) if aid else [],
            )
        )

    submitted_entries = [e for e in leaderboard if e.status == "submitted"]
    all_submitted = len(leaderboard) > 0 and len(submitted_entries) == len(leaderboard)

    my_entry = next((e for e in submitted_entries if e.user_id == current_user.user_id), None)
    my_comparison: StudentComparisonReport | None = None

    if my_entry:
        n_sub = max(1, len(submitted_entries))
        group_avg_score = round(sum(e.score for e in submitted_entries) / n_sub, 2)
        group_avg_acc = round(sum(e.accuracy for e in submitted_entries) / n_sub, 2)
        group_avg_time = round(sum(e.total_time_seconds for e in submitted_entries) / n_sub, 1)

        # Subject-wise comparison across all submitted friends
        all_subjects = sorted(
            {s.subject for e in submitted_entries for s in e.subject_breakdown},
            key=lambda x: SUBJECT_ORDER.get(x, 99),
        )
        subj_comparisons: List[SubjectComparisonItem] = []
        for s_name in all_subjects:
            peer_subjs = [
                next((s for s in e.subject_breakdown if s.subject == s_name), None)
                for e in submitted_entries
            ]
            valid_subjs = [s for s in peer_subjs if s is not None]
            mine = next((s for s in my_entry.subject_breakdown if s.subject == s_name), None)
            if mine and valid_subjs:
                subj_comparisons.append(
                    SubjectComparisonItem(
                        subject=s_name,
                        my_score=mine.score,
                        my_accuracy=mine.accuracy,
                        group_avg_score=round(sum(s.score for s in valid_subjs) / len(valid_subjs), 2),
                        top_score=max(s.score for s in valid_subjs),
                        max_score=mine.max_score,
                    )
                )

        peer_comparisons: List[PeerComparisonItem] = []
        for other in submitted_entries:
            if other.user_id == current_user.user_id:
                continue
            s_diff = round(my_entry.score - other.score, 2)
            a_diff = round(my_entry.accuracy - other.accuracy, 2)
            t_diff = my_entry.total_time_seconds - other.total_time_seconds

            if s_diff > 0:
                note = f"You scored +{s_diff:g} marks higher than {other.username}"
            elif s_diff < 0:
                note = f"{other.username} scored +{abs(s_diff):g} marks higher"
            else:
                note = f"Tied on score with {other.username}"

            if t_diff < 0:
                note += f" · you were {abs(t_diff)}s faster"
            elif t_diff > 0:
                note += f" · {other.username} was {t_diff}s faster"

            peer_comparisons.append(
                PeerComparisonItem(
                    peer_user_id=other.user_id,
                    peer_username=other.username,
                    peer_score=other.score,
                    peer_accuracy=other.accuracy,
                    peer_time_seconds=other.total_time_seconds,
                    score_diff=s_diff,
                    accuracy_diff=a_diff,
                    time_diff_seconds=t_diff,
                    summary_note=note,
                )
            )

        my_comparison = StudentComparisonReport(
            my_rank=my_entry.rank,
            total_participants=len(leaderboard),
            my_score=my_entry.score,
            max_score=max_score,
            my_accuracy=my_entry.accuracy,
            my_time_seconds=my_entry.total_time_seconds,
            group_avg_score=group_avg_score,
            group_avg_accuracy=group_avg_acc,
            group_avg_time_seconds=group_avg_time,
            subject_comparisons=subj_comparisons,
            peer_comparisons=peer_comparisons,
        )

    return FriendMockResultsResponse(
        room=summary,
        all_submitted=all_submitted,
        submitted_count=len(submitted_entries),
        total_participants=len(leaderboard),
        leaderboard=leaderboard,
        my_comparison=my_comparison,
    )
