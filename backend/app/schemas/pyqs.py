"""Pydantic schemas for the Segregated PYQ / Practice Engine."""

from __future__ import annotations

from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field


class TopicOption(BaseModel):
    topic: str
    count: int


class ChapterNode(BaseModel):
    chapter: str
    count: int
    year_counts: dict[int, int] = Field(default_factory=dict)
    year_avg_per_shift: dict[int, float] = Field(default_factory=dict)
    topics: list[TopicOption]


class SubjectNode(BaseModel):
    subject: str
    count: int
    chapters: list[ChapterNode]


class ChapterYearTrend(BaseModel):
    year: int
    shifts: int
    total: int
    mcq: int
    numerical: int
    avg_per_shift: float


class ChapterSummaryResponse(BaseModel):
    exam_code: str
    subject: str
    chapter: str
    total_questions: int
    year_counts: dict[int, int] = Field(default_factory=dict)
    year_avg_per_shift: dict[int, float] = Field(default_factory=dict)
    mcq_count: int
    numerical_count: int
    topics: list[TopicOption]
    trends: list[ChapterYearTrend]


class PracticeFiltersResponse(BaseModel):
    exam_code: str
    total_questions: int
    years: list[int]
    difficulties: list[str]
    question_types: list[str]
    subjects: list[SubjectNode]


class QuestionItem(BaseModel):
    id: UUID
    exam_code: str
    subject: str
    chapter: str
    topic: str
    year: int | None
    shift: str | None
    difficulty: str
    question_type: str
    expected_time_seconds: int
    marks_correct: float
    marks_incorrect: float
    content_latex: str
    options_json: dict[str, Any] | None = None
    image_url: str | None = None
    hint: str | None = None
    repeat_frequency: int = 1
    solution_latex: str | None = None
    video_solution_url: str | None = None
    correct_answer: str | None = None
    mastery_score: float | None = None
    mastery_tier: str | None = None
    user_attempt_status: Literal["unattempted", "correct", "wrong"] | None = None


class PaginatedQuestionsResponse(BaseModel):
    total: int
    limit: int
    offset: int
    order_applied: str
    items: list[QuestionItem]


class PyqSubmitRequest(BaseModel):
    user_id: UUID
    question_id: UUID
    selected_answer: str = Field(..., min_length=1)
    time_spent_seconds: int = Field(..., ge=0)
    mode: Literal["practice", "mock", "sprint", "doubt_review"] = "practice"


class PyqSubmitResponse(BaseModel):
    question_id: UUID
    is_correct: bool
    correct_answer: str
    marks_awarded: float
    time_spent_seconds: int
    expected_time_seconds: int
    behavior_tag: str | None
    mastery_score: float
    mastery_tier: str
    solution_latex: str | None = None
    video_solution_url: str | None = None
