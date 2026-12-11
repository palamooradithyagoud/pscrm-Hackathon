"""Pydantic schemas for the Spaced-Repetition Doubt Queue."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.pyqs import SubjectNode

DEFAULT_DEMO_USER_ID = UUID("00000000-0000-0000-0000-000000000001")

FailureTag = Literal[
    "Concept Gap",
    "Formula Forgot",
    "Calculation / Silly Mistake",
    "Time Trap",
]
DoubtStatus = Literal["unresolved", "reviewed", "cleared"]


class DoubtUpsertRequest(BaseModel):
    user_id: UUID = DEFAULT_DEMO_USER_ID
    question_id: UUID
    failure_tag: FailureTag = "Concept Gap"
    student_note: str | None = Field(default=None, max_length=1000)


class DoubtCounts(BaseModel):
    total: int
    unresolved: int
    reviewed: int
    cleared: int
    due_today: int


class DoubtItem(BaseModel):
    doubt_id: UUID
    question_id: UUID
    status: DoubtStatus
    failure_tag: str
    student_note: str | None = None
    review_streak: int
    next_review_at: datetime
    created_at: datetime
    updated_at: datetime
    # Question fields
    exam_code: str
    subject: str
    chapter: str
    topic: str
    year: int | None = None
    shift: str | None = None
    difficulty: str
    question_type: str
    content_latex: str
    options_json: dict[str, Any] | None = None
    image_url: str | None = None
    solution_latex: str | None = None


class DoubtFiltersResponse(BaseModel):
    counts: DoubtCounts
    years: list[int]
    difficulties: list[str]
    question_types: list[str]
    failure_tags: list[str]
    subjects: list[SubjectNode]


class PaginatedDoubtsResponse(BaseModel):
    total: int
    limit: int
    offset: int
    order_applied: str
    counts: DoubtCounts
    items: list[DoubtItem]


class DoubtReviewRequest(BaseModel):
    selected_answer: str = Field(..., min_length=1)
    time_spent_seconds: int = Field(default=0, ge=0)


class DoubtReviewResponse(BaseModel):
    doubt_id: UUID
    question_id: UUID
    is_correct: bool
    correct_answer: str
    status: DoubtStatus
    review_streak: int
    next_review_at: datetime
    solution_latex: str | None = None
