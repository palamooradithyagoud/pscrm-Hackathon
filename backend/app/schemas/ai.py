"""Pydantic schemas for Upstash Vector RAG and Groq AI doubt solver endpoints."""

from __future__ import annotations

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.pyqs import QuestionItem


class AiStatusResponse(BaseModel):
    vector_configured: bool
    groq_configured: bool
    vector_count: int = 0
    pyq_vector_count: int = 0
    study_material_vector_count: int = 0
    dimension: int = 0
    model: str = ""


class IndexPyqsRequest(BaseModel):
    exam_code: str = "JEE_MAIN"
    batch_size: int = Field(default=100, ge=10, le=200)
    limit: int | None = Field(default=None, ge=1, le=5000)


class IndexPyqsResponse(BaseModel):
    indexed_count: int
    skipped_corrupted_count: int = 0
    total_vector_count: int
    exam_code: str


class SimilarPyqItem(QuestionItem):
    score: float = 0.0


class StudyNoteItem(BaseModel):
    id: str
    subject: str
    booklet: str
    file_name: str
    page_start: int = 1
    page_end: int = 1
    section: str = ""
    content: str
    score: float = 0.0


class StudySearchResponse(BaseModel):
    query: str
    items: list[StudyNoteItem]


class SemanticSearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=1500)
    subject: str | None = None
    top_k: int = Field(default=6, ge=1, le=20)


class SimilarQuestionsRequest(BaseModel):
    question_id: UUID
    top_k: int = Field(default=4, ge=1, le=12)


class SemanticSearchResponse(BaseModel):
    query: str
    items: list[SimilarPyqItem]


class ExplainQuestionRequest(BaseModel):
    question_id: UUID
    mode: Literal["hint", "solution"] = "hint"
    user_wrong_answer: str | None = None


class ExplainQuestionResponse(BaseModel):
    question_id: UUID
    mode: Literal["hint", "solution"]
    content_markdown: str
    model_used: str
    related_pyqs: list[SimilarPyqItem] = Field(default_factory=list)
    related_notes: list[StudyNoteItem] = Field(default_factory=list)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class AskDoubtRequest(BaseModel):
    prompt: str = Field(..., min_length=2, max_length=2000)
    subject: str | None = None
    top_k: int = Field(default=4, ge=1, le=10)
    history: list[ChatTurn] = Field(default_factory=list)
    model: str | None = None
    reasoning_effort: Literal["low", "medium", "high"] = "low"


class AskDoubtResponse(BaseModel):
    answer_markdown: str
    model_used: str
    related_pyqs: list[SimilarPyqItem] = Field(default_factory=list)
    related_notes: list[StudyNoteItem] = Field(default_factory=list)
