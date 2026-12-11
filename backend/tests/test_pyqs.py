"""Automated tests for Practice (PYQ) segregation, randomization, and telemetry."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.routers.pyqs import _check_answer  # noqa: E402
from app.services.analytics import (  # noqa: E402
    classify_behavior_tag,
    classify_mastery_tier,
    compute_ema_mastery,
)


@pytest.fixture(scope="module")
def client() -> TestClient:
    with TestClient(app) as c:
        yield c


def test_health_endpoint(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "connected"}


def test_hierarchical_filters_structure(client: TestClient) -> None:
    resp = client.get("/api/pyqs/filters", params={"exam": "JEE_MAIN"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["exam_code"] == "JEE_MAIN"
    assert data["total_questions"] == 2896
    assert data["years"] == [2026, 2025, 2024]
    assert set(data["question_types"]) == {"MCQ", "NUMERICAL"}

    subject_names = [s["subject"] for s in data["subjects"]]
    assert subject_names == ["Chemistry", "Mathematics", "Physics"]

    total_from_topics = sum(
        t["count"]
        for s in data["subjects"]
        for c in s["chapters"]
        for t in c["topics"]
    )
    assert total_from_topics == 2896


def test_filters_subject_drilldown(client: TestClient) -> None:
    resp = client.get("/api/pyqs/filters", params={"exam": "JEE_MAIN", "subject": "Physics"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_questions"] == 674
    assert len(data["subjects"]) == 1
    assert data["subjects"][0]["subject"] == "Physics"
    assert len(data["subjects"][0]["chapters"]) > 0


def test_default_no_filter_returns_random_pyqs(client: TestClient) -> None:
    r1 = client.get("/api/pyqs")
    r2 = client.get("/api/pyqs")
    assert r1.status_code == 200
    assert r2.status_code == 200

    d1, d2 = r1.json(), r2.json()
    assert d1["total"] == 2896
    assert d1["order_applied"] == "random"
    assert len(d1["items"]) == 20
    assert d1["items"][0]["correct_answer"] is None

    ids1 = [item["id"] for item in d1["items"]]
    ids2 = [item["id"] for item in d2["items"]]
    assert ids1 != ids2


def test_segregation_by_year_subject_chapter_difficulty_type(client: TestClient) -> None:
    f_resp = client.get("/api/pyqs/filters", params={"exam": "JEE_MAIN", "subject": "Physics"})
    physics = f_resp.json()["subjects"][0]
    chapter_name = physics["chapters"][0]["chapter"]
    topic_name = physics["chapters"][0]["topics"][0]["topic"]

    resp = client.get(
        "/api/pyqs",
        params={
            "exam": "JEE_MAIN",
            "subject": "Physics",
            "chapter": chapter_name,
            "topic": topic_name,
            "limit": 10,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["order_applied"] == "year_desc"
    assert len(body["items"]) > 0
    for item in body["items"]:
        assert item["subject"] == "Physics"
        assert item["chapter"] == chapter_name
        assert item["topic"] == topic_name

    num_resp = client.get(
        "/api/pyqs",
        params={"year": 2026, "question_type": "NUMERICAL", "limit": 15},
    )
    assert num_resp.status_code == 200
    num_body = num_resp.json()
    assert len(num_body["items"]) == 15
    for item in num_body["items"]:
        assert item["year"] == 2026
        assert item["question_type"] == "NUMERICAL"

    mcq_resp = client.get(
        "/api/pyqs",
        params={"difficulty": "Intermediate", "question_type": "MCQ", "limit": 10},
    )
    assert mcq_resp.status_code == 200
    for item in mcq_resp.json()["items"]:
        assert item["difficulty"] == "Intermediate"
        assert item["question_type"] == "MCQ"


def test_practice_preview_page_and_check(client: TestClient) -> None:
    page = client.get("/practice")
    assert page.status_code == 200
    assert "JEE Main Practice Section" in page.text
    assert "Attempt Status" in page.text

    q_resp = client.get("/api/pyqs", params={"limit": 2})
    items = q_resp.json()["items"]
    qid1, qid2 = items[0]["id"], items[1]["id"]

    # include_ids (Attempted)
    inc = client.get("/api/pyqs", params=[("include_ids", qid1)])
    assert inc.status_code == 200
    assert inc.json()["total"] == 1
    assert inc.json()["items"][0]["id"] == qid1

    # exclude_ids (Unattempted)
    exc = client.get("/api/pyqs", params=[("exclude_ids", qid1), ("limit", 5)])
    assert exc.status_code == 200
    assert exc.json()["total"] == 2895
    assert all(item["id"] != qid1 for item in exc.json()["items"])

    # Verify the fixed MX2 numerical question returns '2' instead of 'B'
    chk_mx2 = client.post(
        "/api/pyqs/check",
        params={"question_id": "2f541fcd-3b99-40da-9d25-ba69028ee947", "selected_answer": "2"},
    )
    assert chk_mx2.status_code == 200
    assert chk_mx2.json()["is_correct"] is True
    assert chk_mx2.json()["correct_answer"] == "2"

    chk = client.post("/api/pyqs/check", params={"question_id": qid2, "selected_answer": "A"})
    assert chk.status_code == 200
    assert "is_correct" in chk.json()
    assert "correct_answer" in chk.json()


def test_analytics_and_answer_checking() -> None:
    assert compute_ema_mastery(0.50, True, 60, 90) == 0.625
    assert compute_ema_mastery(0.50, True, 200, 90) == 0.5875
    assert compute_ema_mastery(0.50, False, 10, 90) == 0.375

    assert classify_mastery_tier(0.375) == "Weak"
    assert classify_mastery_tier(0.625) == "Moderate"
    assert classify_mastery_tier(0.80) == "Strong"

    assert classify_behavior_tag(True, 60, 90) == "Mastered"
    assert classify_behavior_tag(True, 200, 90) == "Time Sink"
    assert classify_behavior_tag(False, 10, 90) == "Impulsive Guess"
    assert classify_behavior_tag(False, 150, 90) == "Conceptual Trap"

    assert _check_answer("MCQ", " c ", "C") is True
    assert _check_answer("MCQ", "B", "A or B or C or D") is True
    assert _check_answer("NUMERICAL", "12.50", "12.5") is True
    assert _check_answer("NUMERICAL", "3/2", "1.5") is True
    assert _check_answer("NUMERICAL", "12/13", "0.923") is True
    assert _check_answer("NUMERICAL", "-38", "38 or -38") is True
    assert _check_answer("NUMERICAL", "12.6", "12.5") is False
