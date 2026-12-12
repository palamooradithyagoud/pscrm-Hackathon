"""Pydantic schemas for Upstash Vector RAG, Groq AI doubt solver, and Visual Mentor blocks."""

from __future__ import annotations

from typing import Annotated, Any, Literal, Union
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.schemas.pyqs import QuestionItem
from app.services.mentor_media import (
    CURATED_MEDIA_REGISTRY,
    RENDERER_PARAM_MODELS,
    validate_and_resolve_visual,
)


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


class MentorCitation(BaseModel):
    file_name: str = Field(..., min_length=1, max_length=240)
    page_label: str = Field(..., min_length=1, max_length=40)
    coverage_note: str = Field(..., min_length=1, max_length=320)


class SymbolDefinition(BaseModel):
    symbol: str = Field(..., min_length=1, max_length=60)
    meaning: str = Field(..., min_length=1, max_length=200)
    unit: str = Field(default="", max_length=60)


class ExplanationBlock(BaseModel):
    type: Literal["explanation"] = "explanation"
    title: str = Field(default="Explanation", min_length=1, max_length=120)
    content: str = Field(..., min_length=10, max_length=4000)
    citations: list[MentorCitation] = Field(default_factory=list)


class EquationBlock(BaseModel):
    type: Literal["equation"] = "equation"
    label: str = Field(..., min_length=1, max_length=120)
    latex: str = Field(..., min_length=2, max_length=800)
    symbols: list[SymbolDefinition] = Field(default_factory=list, max_length=10)


class VisualBlock(BaseModel):
    type: Literal["visual"] = "visual"
    visual_id: str | None = None
    mode: Literal["asset", "renderer", "gemini_dynamic"]
    visual_kind: Literal["diagram", "animation", "comparison"]
    asset_id: str | None = None
    renderer: str | None = None
    params: dict[str, Any] = Field(default_factory=dict)
    caption: str = Field(..., min_length=5, max_length=400)
    alt_text: str = Field(..., min_length=5, max_length=400)
    asset_url: str | None = None
    static_asset_url: str | None = None
    prompt_hint: str | None = None
    svg_markup: str | None = None
    status: Literal["pending", "ready", "fallback"] = "ready"
    visual_source: Literal["asset", "renderer", "gemini"] = "renderer"

    @model_validator(mode="before")
    @classmethod
    def _validate_visual(cls, data: Any) -> Any:
        if isinstance(data, dict):
            return validate_and_resolve_visual(data)
        return data

    @model_validator(mode="after")
    def _verify_resolved_target(self) -> "VisualBlock":
        if self.mode == "asset":
            if not self.asset_id or self.asset_id not in CURATED_MEDIA_REGISTRY:
                raise ValueError(f"Unverified asset_id: {self.asset_id!r}")
        elif self.mode == "renderer":
            if not self.renderer or self.renderer not in RENDERER_PARAM_MODELS:
                raise ValueError(f"Unverified renderer: {self.renderer!r}")
        return self


class InsightBlock(BaseModel):
    type: Literal["insight"] = "insight"
    title: str = Field(default="JEE Main Pattern & Strategy", min_length=2, max_length=140)
    jee_weightage: str = Field(..., min_length=4, max_length=400)
    common_trap: str = Field(..., min_length=4, max_length=400)
    key_takeaways: list[str] = Field(default_factory=list, max_length=5)


class WorkedExampleBlock(BaseModel):
    type: Literal["worked_example"] = "worked_example"
    title: str = Field(..., min_length=2, max_length=140)
    problem: str = Field(..., min_length=10, max_length=1200)
    steps: list[str] = Field(..., min_length=1, max_length=10)
    final_answer: str = Field(..., min_length=1, max_length=300)


class QuizQuestion(BaseModel):
    id: str = Field(..., min_length=1, max_length=40)
    category: Literal["concept", "application", "common_mistake"]
    prompt: str = Field(..., min_length=8, max_length=600)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=8, max_length=600)


class QuizBlock(BaseModel):
    type: Literal["quiz"] = "quiz"
    title: str = Field(default="Quick Check", min_length=2, max_length=120)
    questions: list[QuizQuestion] = Field(..., min_length=3, max_length=3)

    @model_validator(mode="after")
    def _verify_three_distinct_categories(self) -> "QuizBlock":
        categories = {q.category for q in self.questions}
        if len(categories) != 3:
            # Ensure we have exactly concept, application, and common_mistake
            expected = ["concept", "application", "common_mistake"]
            for idx, q in enumerate(self.questions):
                q.category = expected[idx]  # type: ignore[assignment]
        return self


MentorBlock = Annotated[
    Union[
        ExplanationBlock,
        EquationBlock,
        VisualBlock,
        InsightBlock,
        WorkedExampleBlock,
        QuizBlock,
    ],
    Field(discriminator="type"),
]


class MentorResponsePayload(BaseModel):
    blocks: list[MentorBlock] = Field(..., min_length=3, max_length=14)

    @model_validator(mode="after")
    def _ensure_explanation_visual_and_quiz(self) -> "MentorResponsePayload":
        types = [b.type for b in self.blocks]
        if "explanation" not in types:
            raise ValueError("Mentor response must include at least one explanation block.")
        if "visual" not in types:
            raise ValueError("Mentor response must include at least one visual block.")
        if "quiz" not in types:
            raise ValueError("Mentor response must include a 3-question quiz block.")
        return self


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
    mentor_blocks: list[MentorBlock] = Field(default_factory=list)
