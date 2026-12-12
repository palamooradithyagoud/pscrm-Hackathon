"""Integration tests for Upstash Vector RAG (PYQs + Narayana MLM PDFs) and Groq AI endpoints."""

from __future__ import annotations

from uuid import uuid4

from fastapi.testclient import TestClient


def test_ai_status(client: TestClient) -> None:
    resp = client.get("/api/ai/status")
    assert resp.status_code == 200
    body = resp.json()
    assert body["vector_configured"] is True
    assert body["groq_configured"] is True
    assert body["vector_count"] >= 4000
    assert body["pyq_vector_count"] >= 2800
    assert body["study_material_vector_count"] >= 1300
    assert body["dimension"] == 1536
    assert body["model"]


def test_ai_search_and_similar(client: TestClient) -> None:
    search_resp = client.post(
        "/api/ai/search",
        json={
            "query": "definite integration King property",
            "subject": "Mathematics",
            "top_k": 3,
        },
    )
    assert search_resp.status_code == 200
    items = search_resp.json()["items"]
    assert 1 <= len(items) <= 3
    assert all(item["subject"] == "Mathematics" for item in items)
    assert all(item["score"] > 0 for item in items)

    first_id = items[0]["id"]
    sim_resp = client.post(
        "/api/ai/similar",
        json={"question_id": first_id, "top_k": 2},
    )
    assert sim_resp.status_code == 200
    sim_items = sim_resp.json()["items"]
    assert len(sim_items) >= 1
    assert all(item["id"] != first_id for item in sim_items)


def test_ai_notes_search_narayana_mlm(client: TestClient) -> None:
    for query, subject in [
        ("Preparation of potassium permanganate from pyrolusite MnO2 KOH", "Chemistry"),
        ("Prove equivalence relation reflexive symmetric transitive", "Mathematics"),
        ("Gauss law electric field due to infinite line charge dipole torque", "Physics"),
    ]:
        resp = client.post(
            "/api/ai/notes/search",
            json={"query": query, "subject": subject, "top_k": 3},
        )
        assert resp.status_code == 200
        notes = resp.json()["items"]
        assert 1 <= len(notes) <= 3
        assert all(note["subject"] == subject for note in notes)
        assert all(note["score"] > 0 and len(note["content"]) > 40 for note in notes)


def test_ai_explain_hint_and_solution(client: TestClient) -> None:
    search_resp = client.post(
        "/api/ai/search",
        json={"query": "photoelectric stopping potential", "subject": "Physics", "top_k": 1},
    )
    assert search_resp.status_code == 200
    qid = search_resp.json()["items"][0]["id"]

    hint_resp = client.post(
        "/api/ai/explain",
        json={"question_id": qid, "mode": "hint", "user_wrong_answer": "A"},
    )
    assert hint_resp.status_code == 200
    hint_data = hint_resp.json()
    assert hint_data["mode"] == "hint"
    assert hint_data["model_used"]
    assert len(hint_data["content_markdown"].strip()) > 20
    assert len(hint_data["related_notes"]) >= 1

    sol_resp = client.post(
        "/api/ai/explain",
        json={"question_id": qid, "mode": "solution"},
    )
    assert sol_resp.status_code == 200
    sol_data = sol_resp.json()
    assert sol_data["mode"] == "solution"
    assert sol_data["model_used"]
    assert len(sol_data["content_markdown"].strip()) > 30
    assert len(sol_data["related_notes"]) >= 1

    missing_resp = client.post(
        "/api/ai/explain",
        json={"question_id": str(uuid4()), "mode": "hint"},
    )
    assert missing_resp.status_code == 404


def test_ai_ask_doubt_with_history(client: TestClient) -> None:
    resp = client.post(
        "/api/ai/ask",
        json={
            "prompt": "How is potassium permanganate prepared from pyrolusite and what equations are involved?",
            "subject": "Chemistry",
            "top_k": 3,
            "history": [
                {"role": "user", "content": "I am revising d and f block reactions."},
                {"role": "assistant", "content": "Sure, let's review KMnO4 and K2Cr2O7 preparations."},
            ],
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["model_used"]
    assert len(body["answer_markdown"].strip()) > 30
    assert len(body["related_notes"]) >= 1


def test_ai_casual_and_offtopic_skip_false_matches(client: TestClient) -> None:
    greeting_resp = client.post(
        "/api/ai/ask",
        json={"prompt": "hi how are uh", "top_k": 4},
    )
    assert greeting_resp.status_code == 200
    greeting_body = greeting_resp.json()
    assert len(greeting_body["answer_markdown"].strip()) > 5
    assert greeting_body["related_pyqs"] == []
    assert greeting_body["related_notes"] == []

    offtopic_resp = client.post(
        "/api/ai/ask",
        json={"prompt": "tell me a funny cricket story", "top_k": 4},
    )
    assert offtopic_resp.status_code == 200
    offtopic_body = offtopic_resp.json()
    assert offtopic_body["related_pyqs"] == []
    assert offtopic_body["related_notes"] == []


def test_ai_ask_stream_line_by_line(client: TestClient) -> None:
    with client.stream(
        "POST",
        "/api/ai/ask/stream",
        json={
            "prompt": "State Gauss law in electrostatics in 3 short lines.",
            "subject": "Physics",
            "top_k": 2,
        },
    ) as resp:
        assert resp.status_code == 200
        body = "".join(resp.iter_text())
    assert "event: sources" in body
    assert "event: line" in body
    assert "event: done" in body


def test_ai_trend_comparison_grounded_in_sql_without_fake_cards(client: TestClient) -> None:
    resp = client.post(
        "/api/ai/ask",
        json={
            "prompt": "give the trend of the chemistry compare with 2025 and 2026 lesson wise give me comparision table",
            "top_k": 4,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    ans = body["answer_markdown"]
    assert body["related_pyqs"] == []
    assert body["related_notes"] == []
    assert "|" in ans
    assert "2-mark" not in ans.lower()
    assert "3-mark" not in ans.lower()
    assert "chemical kinetics" in ans.lower() or "coordination" in ans.lower()
