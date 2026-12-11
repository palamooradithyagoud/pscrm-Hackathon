"""Pydantic schemas for the Custom & Standard Mock Test Engine + Diagnostics."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.doubts import DEFAULT_DEMO_USER_ID


class MockGenerateRequest(BaseModel):
    user_id: UUID = DEFAULT_DEMO_USER_ID
    exam_code: str = "JEE_MAIN"
    mode: Literal["shift", "custom"] = "custom"
    subjects: list[Literal["Physics", "Chemistry", "Mathematics"]] = Field(
        default_factory=lambda: ["Physics", "Chemistry", "Mathematics"],
        min_length=1,
    )
    questions_per_subject: int = Field(default=25, ge=1, le=30)
    difficulty: Literal["Basic", "Intermediate", "Advanced"] | None = None
    question_type: Literal["MCQ", "NUMERICAL"] | None = None
    year: int | None = None
    chapter: str | None = None
    history_filter: Literal["all", "unattempted", "attempted", "previously_wrong"] = "all"
    exclude_ids: list[UUID] | None = None
    include_ids: list[UUID] | None = None
    duration_minutes: int | None = Field(default=None, ge=5, le=240)


class MockQuestionItem(BaseModel):
    id: UUID
    subject: str
    chapter: str
    topic: str
    year: int | None = None
    shift: str | None = None
    difficulty: str
    question_type: Literal["MCQ", "NUMERICAL"]
    expected_time_seconds: int
    marks_correct: float
    marks_incorrect: float
    content_latex: str
    options_json: dict[str, Any] | None = None
    image_url: str | None = None


class MockGenerateResponse(BaseModel):
    mock_test_id: UUID
    attempt_id: UUID
    title: str
    mode: str
    subjects: list[str]
    duration_minutes: int
    started_at: datetime
    total_questions: int
    questions: list[MockQuestionItem]


class MockAnswerSubmission(BaseModel):
    question_id: UUID
    selected_answer: str | None = None
    time_spent_seconds: int = Field(default=0, ge=0)


class MockSubmitRequest(BaseModel):
    answers: list[MockAnswerSubmission]
    total_time_seconds: int = Field(default=0, ge=0)


class MockQuestionDiagnostic(BaseModel):
    question_id: UUID
    subject: str
    chapter: str
    topic: str
    year: int | None = None
    difficulty: str
    question_type: Literal["MCQ", "NUMERICAL"]
    content_latex: str
    options_json: dict[str, Any] | None = None
    image_url: str | None = None
    selected_answer: str | None = None
    correct_answer: str
    is_correct: bool | None = None  # None when skipped/unattempted
    marks_awarded: float
    time_spent_seconds: int
    expected_time_seconds: int
    behavior_tag: str | None = None
    solution_latex: str | None = None


class BehavioralSummary(BaseModel):
    mastered: int = 0
    time_sink: int = 0
    impulsive_guess: int = 0
    conceptual_trap: int = 0
    skipped: int = 0
    stamina_drop: bool = False
    first_third_accuracy: float | None = None
    final_third_accuracy: float | None = None


class SubjectProgress(BaseModel):
    subject: str
    total: int
    correct: int
    incorrect: int
    skipped: int
    score: float
    accuracy: float
    avg_time_seconds: float


class ChapterFocusItem(BaseModel):
    subject: str
    chapter: str
    topic: str
    attempts: int
    correct: int
    accuracy: float
    avg_time_seconds: float
    mastery_score: float
    mastery_tier: str
    recommendation: str


class ProgressReport(BaseModel):
    subject_breakdown: list[SubjectProgress]
    weak_areas: list[ChapterFocusItem]
    action_plan: list[str]


class MockSubmitResponse(BaseModel):
    attempt_id: UUID
    mock_test_id: UUID
    score: float
    max_score: float
    accuracy: float
    correct_count: int
    incorrect_count: int
    skipped_count: int
    total_time_seconds: int
    submitted_at: datetime
    diagnostics: BehavioralSummary
    progress_report: ProgressReport
    questions: list[MockQuestionDiagnostic]
