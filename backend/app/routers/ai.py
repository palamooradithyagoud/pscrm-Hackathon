"""AI Doubt Solver, Semantic PYQ Search, and Upstash Vector RAG endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.ai import (
    AiStatusResponse,
    AskDoubtRequest,
    AskDoubtResponse,
    ExplainQuestionRequest,
    ExplainQuestionResponse,
    IndexPyqsRequest,
    IndexPyqsResponse,
    SemanticSearchRequest,
    SemanticSearchResponse,
    SimilarQuestionsRequest,
    StudySearchResponse,
)
from app.services.ai_rag import (
    answer_doubt_with_rag,
    generate_question_explanation,
    get_ai_status,
    semantic_search_notes,
    semantic_search_pyqs,
    stream_doubt_with_rag,
    sync_questions_to_upstash,
)
from sqlalchemy import text

router = APIRouter(prefix="/ai", tags=["AI & Vector Search"])


@router.get("/status", response_model=AiStatusResponse)
async def ai_status() -> AiStatusResponse:
    """Report Upstash Vector index stats and Groq configuration."""
    return AiStatusResponse(**(await get_ai_status()))


@router.post("/index-pyqs", response_model=IndexPyqsResponse)
async def index_pyqs_endpoint(
    payload: IndexPyqsRequest,
    db: AsyncSession = Depends(get_db),
) -> IndexPyqsResponse:
    """Sync verified PYQs from Supabase PostgreSQL into Upstash Vector."""
    res = await sync_questions_to_upstash(
        db=db,
        exam_code=payload.exam_code,
        batch_size=payload.batch_size,
        limit=payload.limit,
    )
    return IndexPyqsResponse(**res)


@router.post("/search", response_model=SemanticSearchResponse)
async def semantic_search_endpoint(
    payload: SemanticSearchRequest,
    db: AsyncSession = Depends(get_db),
) -> SemanticSearchResponse:
    """Semantically retrieve matching JEE Main PYQs from Upstash Vector."""
    items = await semantic_search_pyqs(
        query=payload.query,
        db=db,
        subject=payload.subject,
        top_k=payload.top_k,
    )
    return SemanticSearchResponse(query=payload.query, items=items)


@router.post("/notes/search", response_model=StudySearchResponse)
async def search_study_notes_endpoint(payload: SemanticSearchRequest) -> StudySearchResponse:
    """Semantically search Narayana MLM proofs, formulas, derivations, and reactions."""
    items = await semantic_search_notes(
        query=payload.query,
        subject=payload.subject,
        top_k=payload.top_k,
    )
    return StudySearchResponse(query=payload.query, items=items)


@router.post("/similar", response_model=SemanticSearchResponse)
async def similar_questions_endpoint(
    payload: SimilarQuestionsRequest,
    db: AsyncSession = Depends(get_db),
) -> SemanticSearchResponse:
    """Find conceptually similar JEE Main PYQs for a given question ID."""
    row = (
        await db.execute(
            text("SELECT subject, chapter, topic, content_latex FROM questions WHERE id = :qid"),
            {"qid": str(payload.question_id)},
        )
    ).mappings().first()
    if row is None:
        return SemanticSearchResponse(query="", items=[])

    query_text = f"{row['subject']} {row['chapter']} {row['topic']} {row['content_latex'][:500]}"
    items = await semantic_search_pyqs(
        query=query_text,
        db=db,
        subject=row["subject"],
        top_k=payload.top_k,
        exclude_question_id=payload.question_id,
    )
    return SemanticSearchResponse(query=query_text, items=items)


@router.post("/explain", response_model=ExplainQuestionResponse)
async def explain_question_endpoint(
    payload: ExplainQuestionRequest,
    db: AsyncSession = Depends(get_db),
) -> ExplainQuestionResponse:
    """Generate an AI hint or step-by-step solution via Groq + Upstash Vector context."""
    res = await generate_question_explanation(
        question_id=payload.question_id,
        mode=payload.mode,
        user_wrong_answer=payload.user_wrong_answer,
        db=db,
    )
    return ExplainQuestionResponse(**res)


@router.post("/ask", response_model=AskDoubtResponse)
async def ask_doubt_endpoint(
    payload: AskDoubtRequest,
    db: AsyncSession = Depends(get_db),
) -> AskDoubtResponse:
    """Answer any JEE doubt using Upstash Vector PYQ + Narayana MLM retrieval + Groq LLM."""
    res = await answer_doubt_with_rag(
        prompt=payload.prompt,
        subject=payload.subject,
        top_k=payload.top_k,
        history=payload.history,
        db=db,
        preferred_model=payload.model,
        reasoning_effort=payload.reasoning_effort,
    )
    return AskDoubtResponse(**res)


@router.post("/ask/stream")
async def ask_doubt_stream_endpoint(
    payload: AskDoubtRequest,
    db: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Stream any JEE doubt line-by-line using SSE + Upstash Vector + Groq LLM."""
    return StreamingResponse(
        stream_doubt_with_rag(
            prompt=payload.prompt,
            subject=payload.subject,
            top_k=payload.top_k,
            history=payload.history,
            db=db,
            preferred_model=payload.model,
            reasoning_effort=payload.reasoning_effort,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
