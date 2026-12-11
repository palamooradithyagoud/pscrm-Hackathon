"""Automated tests for Spaced-Repetition Doubt Queue (FIFO + segregation + state machine)."""

from __future__ import annotations

import time

from fastapi.testclient import TestClient


def test_doubts_page_renders(client: TestClient) -> None:
    resp = client.get("/doubts")
    assert resp.status_code == 200
    assert "Spaced-Repetition Doubt Queue" in resp.text


def test_doubt_queue_fifo_segregation_and_state_machine(client: TestClient) -> None:
    # Pick 1 Physics MCQ and 1 Mathematics NUMERICAL from live DB
    q_phys = client.get(
        "/api/pyqs",
        params={"subject": "Physics", "question_type": "MCQ", "limit": 1},
    ).json()["items"][0]
    q_math = client.get(
        "/api/pyqs",
        params={"subject": "Mathematics", "question_type": "NUMERICAL", "limit": 1},
    ).json()["items"][0]

    # Add Physics first, then Mathematics (to test FIFO ordering)
    r1 = client.post(
        "/api/doubts",
        json={"question_id": q_phys["id"], "failure_tag": "Concept Gap", "student_note": "Test 1"},
    )
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["status"] == "unresolved"

    time.sleep(0.05)

    r2 = client.post(
        "/api/doubts",
        json={"question_id": q_math["id"], "failure_tag": "Formula Forgot", "student_note": "Test 2"},
    )
    assert r2.status_code == 200
    d2 = r2.json()

    try:
        # 1. Default FIFO order puts d1 before d2
        dq_resp = client.get("/api/doubts")
        assert dq_resp.status_code == 200
        dq = dq_resp.json()
        assert dq["order_applied"] == "fifo"
        ids_in_order = [item["doubt_id"] for item in dq["items"]]
        assert ids_in_order.index(d1["doubt_id"]) < ids_in_order.index(d2["doubt_id"])

        # 2. Segregation by subject & question_type
        math_num = client.get(
            "/api/doubts",
            params={"subject": "Mathematics", "question_type": "NUMERICAL"},
        )
        assert math_num.status_code == 200
        assert all(
            it["subject"] == "Mathematics" and it["question_type"] == "NUMERICAL"
            for it in math_num.json()["items"]
        )

        # 3. Filters endpoint returns counts and hierarchy
        flt = client.get("/api/doubts/filters")
        assert flt.status_code == 200
        assert flt.json()["counts"]["total"] >= 2

        # 4. State machine on d1: wrong -> unresolved (streak 0), correct #1 -> reviewed (streak 1), correct #2 -> cleared (streak 2)
        true_ans = client.post(
            "/api/pyqs/check",
            params={"question_id": q_phys["id"], "selected_answer": "A"},
        ).json()["correct_answer"]
        wrong_ans = "B" if true_ans != "B" else "C"

        rev_wrong = client.post(
            f"/api/doubts/{d1['doubt_id']}/review",
            json={"selected_answer": wrong_ans, "time_spent_seconds": 25},
        )
        assert rev_wrong.status_code == 200
        assert rev_wrong.json()["is_correct"] is False
        assert rev_wrong.json()["status"] == "unresolved"
        assert rev_wrong.json()["review_streak"] == 0

        rev_1 = client.post(
            f"/api/doubts/{d1['doubt_id']}/review",
            json={"selected_answer": true_ans, "time_spent_seconds": 30},
        )
        assert rev_1.status_code == 200
        assert rev_1.json()["is_correct"] is True
        assert rev_1.json()["status"] == "reviewed"
        assert rev_1.json()["review_streak"] == 1

        rev_2 = client.post(
            f"/api/doubts/{d1['doubt_id']}/review",
            json={"selected_answer": true_ans, "time_spent_seconds": 20},
        )
        assert rev_2.status_code == 200
        assert rev_2.json()["is_correct"] is True
        assert rev_2.json()["status"] == "cleared"
        assert rev_2.json()["review_streak"] == 2
    finally:
        # Clean up test entries
        client.delete(f"/api/doubts/{d1['doubt_id']}")
        client.delete(f"/api/doubts/{d2['doubt_id']}")
