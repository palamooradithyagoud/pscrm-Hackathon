"""Automated tests for Custom/Standard Mock Tests, realistic timers, diagnostics & Mistake Replay."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_mock_realistic_subject_timers(client: TestClient) -> None:
    # 1 subject, 25 Qs -> 60 mins
    r1 = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Physics"], "questions_per_subject": 25},
    )
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["duration_minutes"] == 60
    assert d1["total_questions"] == 25
    assert all(q["subject"] == "Physics" for q in d1["questions"])

    # 2 subjects, 25 Qs/subj (50 total) -> 120 mins
    r2 = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Chemistry", "Mathematics"], "questions_per_subject": 25},
    )
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["duration_minutes"] == 120
    assert d2["total_questions"] == 50
    assert {q["subject"] for q in d2["questions"]} == {"Chemistry", "Mathematics"}

    # Custom smaller count: 2 subjects, 5 Qs/subj (10 total) -> 24 mins (2.4 mins/Q)
    r_custom = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Physics", "Chemistry"], "questions_per_subject": 5},
    )
    assert r_custom.status_code == 200
    assert r_custom.json()["total_questions"] == 10
    assert r_custom.json()["duration_minutes"] == 24

    # 3 subjects -> 180 mins, canonical Physics -> Chemistry -> Mathematics order, 20 MCQ + 5 Numerical for 25/subj
    r3 = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Mathematics", "Physics", "Chemistry"], "questions_per_subject": 25},
    )
    assert r3.status_code == 200
    d3 = r3.json()
    assert d3["duration_minutes"] == 180
    assert d3["subjects"] == ["Physics", "Chemistry", "Mathematics"]
    assert d3["total_questions"] == 75
    for idx, subj in enumerate(["Physics", "Chemistry", "Mathematics"]):
        chunk = d3["questions"][idx * 25 : (idx + 1) * 25]
        assert all(q["subject"] == subj for q in chunk)
        assert all(q["question_type"] == "MCQ" for q in chunk[:20])
        assert all(q["question_type"] == "NUMERICAL" for q in chunk[20:])


def test_mock_submit_diagnostics_and_mistake_replay(client: TestClient) -> None:
    gen = client.post(
        "/api/mocks/custom",
        json={
            "subjects": ["Physics", "Mathematics"],
            "questions_per_subject": 2,
            "question_type": "MCQ",
        },
    )
    assert gen.status_code == 200
    mock_data = gen.json()
    attempt_id = mock_data["attempt_id"]
    questions = mock_data["questions"]
    assert len(questions) == 4
    assert all(q["question_type"] == "MCQ" for q in questions)

    # Fetch true answer for Q0 so we guarantee 1 correct + 2 wrong (Impulsive Guess & Conceptual Trap) + 1 skipped
    q0_chk = client.post(
        "/api/pyqs/check",
        params={"question_id": questions[0]["id"], "selected_answer": "A"},
    ).json()
    q1_chk = client.post(
        "/api/pyqs/check",
        params={"question_id": questions[1]["id"], "selected_answer": "A"},
    ).json()
    q2_chk = client.post(
        "/api/pyqs/check",
        params={"question_id": questions[2]["id"], "selected_answer": "A"},
    ).json()

    wrong1 = "B" if q1_chk["correct_answer"] != "B" else "C"
    wrong2 = "B" if q2_chk["correct_answer"] != "B" else "C"

    sub = client.post(
        f"/api/mocks/{attempt_id}/submit",
        json={
            "total_time_seconds": 210,
            "answers": [
                {"question_id": questions[0]["id"], "selected_answer": q0_chk["correct_answer"], "time_spent_seconds": 45},
                {"question_id": questions[1]["id"], "selected_answer": wrong1, "time_spent_seconds": 8},
                {"question_id": questions[2]["id"], "selected_answer": wrong2, "time_spent_seconds": 150},
            ],
        },
    )
    assert sub.status_code == 200
    report = sub.json()
    assert report["correct_count"] == 1
    assert report["incorrect_count"] == 2
    assert report["skipped_count"] == 1
    assert report["score"] == 2.0  # +4 - 1 - 1
    assert report["diagnostics"]["mastered"] == 1
    assert report["diagnostics"]["impulsive_guess"] == 1
    assert report["diagnostics"]["conceptual_trap"] == 1
    assert report["diagnostics"]["skipped"] == 1
    assert len(report["progress_report"]["subject_breakdown"]) == 2
    assert len(report["progress_report"]["weak_areas"]) >= 1
    assert len(report["progress_report"]["action_plan"]) >= 1

    # Duplicate submit guard -> 409 Conflict
    dup_sub = client.post(
        f"/api/mocks/{attempt_id}/submit",
        json={"total_time_seconds": 210, "answers": []},
    )
    assert dup_sub.status_code == 409

    # 1-Click Mistake Replay
    replay = client.post(f"/api/mocks/{attempt_id}/mistake-replay")
    assert replay.status_code == 200
    rep_data = replay.json()
    assert rep_data["mode"] == "mistake_replay"
    assert rep_data["total_questions"] == 2


def test_mock_edge_cases_skipped_all_and_empty_filter(client: TestClient) -> None:
    # Empty include_ids -> 404
    empty = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Physics"], "questions_per_subject": 5, "include_ids": []},
    )
    assert empty.status_code == 404

    # All-skipped submission -> 0 score, 0% accuracy, 0/409 on replay
    gen = client.post(
        "/api/mocks/generate",
        json={"subjects": ["Chemistry"], "questions_per_subject": 2, "question_type": "NUMERICAL"},
    )
    assert gen.status_code == 200
    att_id = gen.json()["attempt_id"]
    sub = client.post(f"/api/mocks/{att_id}/submit", json={"total_time_seconds": 5, "answers": []})
    assert sub.status_code == 200
    body = sub.json()
    assert body["score"] == 0.0
    assert body["accuracy"] == 0.0
    assert body["skipped_count"] == 2
    assert client.post(f"/api/mocks/{att_id}/mistake-replay").status_code == 404
