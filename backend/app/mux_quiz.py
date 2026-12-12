"""Generate 3-question interactive JEE quizzes grounded in the previous 3 Mux Trick Bits videos."""

from __future__ import annotations

import asyncio
import base64
import hashlib
import json
import re
from collections import OrderedDict
from typing import Any

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field

from app.core.config import get_settings as get_core_settings

_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
_QUIZ_CACHE_MAX = 64
_REELS_QUIZ_CACHE: OrderedDict[str, "ReelsQuizResponse"] = OrderedDict()
_THINK_RE = re.compile(r"<think>[\s\S]*?</think>\s*", re.IGNORECASE)


class ReelsQuizRequest(BaseModel):
    playback_ids: list[str] = Field(..., min_length=1, max_length=3)
    titles: list[str] = Field(default_factory=list, max_length=3)


class ReelsQuizQuestion(BaseModel):
    id: str = Field(..., min_length=1, max_length=40)
    video_index: int = Field(..., ge=1, le=3)
    video_topic: str = Field(..., min_length=2, max_length=120)
    prompt: str = Field(..., min_length=8, max_length=600)
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str = Field(..., min_length=8, max_length=600)


class ReelsQuizResponse(BaseModel):
    quiz_id: str
    playback_ids: list[str]
    topics: list[str] = Field(default_factory=list)
    questions: list[ReelsQuizQuestion] = Field(..., min_length=3, max_length=3)


def _strip_fences(raw: str) -> str:
    cleaned = _THINK_RE.sub("", raw or "").strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    return cleaned.strip()


async def _fetch_mux_storyboard_b64(client: httpx.AsyncClient, playback_id: str) -> str | None:
    """Fetch Mux auto-generated storyboard JPEG for visual concept inspection."""
    urls = [
        f"https://image.mux.com/{playback_id}/storyboard.jpg",
        f"https://image.mux.com/{playback_id}/thumbnail.jpg?width=720&height=1280&fit_mode=smartcrop",
    ]
    for url in urls:
        try:
            resp = await client.get(url)
            if resp.status_code == 200 and resp.content:
                return base64.b64encode(resp.content).decode("ascii")
        except Exception:
            continue
    return None


async def generate_reels_quiz(req: ReelsQuizRequest) -> ReelsQuizResponse:
    """Inspect up to 3 previous Mux reel storyboards via Gemini and produce 3 MCQs."""
    pb_ids = [pb.strip() for pb in req.playback_ids if pb.strip()]
    if not pb_ids:
        raise HTTPException(status_code=422, detail="At least one valid playback_id is required.")

    cache_key = hashlib.sha256("|".join(pb_ids).encode("utf-8")).hexdigest()
    cached = _REELS_QUIZ_CACHE.get(cache_key)
    if cached is not None:
        _REELS_QUIZ_CACHE.move_to_end(cache_key)
        return cached

    settings = get_core_settings()
    gemini_key = settings.GEMINI_API_KEY.strip()
    if not gemini_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is required to generate video quizzes.")

    async with httpx.AsyncClient(timeout=18.0) as client:
        images_b64 = await asyncio.gather(
            *[_fetch_mux_storyboard_b64(client, pb) for pb in pb_ids]
        )

    title_hints = "\n".join(
        f"- Video {i + 1} (playback_id={pb}): title hint = {req.titles[i] if i < len(req.titles) else 'Short JEE clip'}"
        for i, pb in enumerate(pb_ids)
    )

    instruction = f"""You are RankUp's JEE Main Trick Bits quiz generator.
The student just watched {len(pb_ids)} short vertical educational video(s):
{title_hints}

The storyboard frames attached in order belong to Video 1{', Video 2' if len(pb_ids) >= 2 else ''}{', Video 3' if len(pb_ids) >= 3 else ''}.
Read the equations, graphs, diagrams, and captions shown inside each video's storyboard carefully!

Return STRICT VALID JSON matching this exact object:
{{
  "topics": ["Exact topic of Video 1", "Exact topic of Video 2", "Exact topic of Video 3"],
  "questions": [
    {{
      "id": "rq1",
      "video_index": 1,
      "video_topic": "Exact concise topic shown in Video 1",
      "prompt": "Sharp MCQ testing the exact concept, formula, or trick shown in Video 1 using clean KaTeX ($...$)",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Concise 1-2 sentence explanation referencing the key rule/equation ($...$)"
    }},
    {{
      "id": "rq2",
      "video_index": {min(2, len(pb_ids))},
      "video_topic": "Exact concise topic shown in Video {min(2, len(pb_ids))}",
      "prompt": "...",
      "options": ["...", "...", "...", "..."],
      "correct_index": 1,
      "explanation": "..."
    }},
    {{
      "id": "rq3",
      "video_index": {min(3, len(pb_ids))},
      "video_topic": "Exact concise topic shown in Video {min(3, len(pb_ids))}",
      "prompt": "...",
      "options": ["...", "...", "...", "..."],
      "correct_index": 2,
      "explanation": "..."
    }}
  ]
}}

RULES:
- Exactly 3 questions total, spanning all {len(pb_ids)} video(s).
- Exactly 4 distinct options per question, integer correct_index 0..3.
- Wrap all math expressions neatly in $...$ delimiters (no raw markdown **bold** asterisks).
"""

    parts: list[dict[str, Any]] = [{"text": instruction}]
    for idx, b64 in enumerate(images_b64, start=1):
        if b64:
            parts.append({"text": f"Storyboard frames for Video {idx}:"})
            parts.append({"inlineData": {"mimeType": "image/jpeg", "data": b64}})

    models = list(
        dict.fromkeys(
            [
                settings.GEMINI_VISUAL_MODEL.strip() or "gemini-3.5-flash-lite",
                "gemini-3.5-flash-lite",
                "gemini-3.1-flash-lite-preview",
                "gemini-3-flash-preview",
            ]
        )
    )

    last_exc: Exception | None = None
    async with httpx.AsyncClient(timeout=25.0) as client:
        for model_name in models:
            if not model_name:
                continue
            url = f"{_GEMINI_API_BASE}/{model_name}:generateContent"
            try:
                resp = await client.post(
                    url,
                    params={"key": gemini_key},
                    json={
                        "contents": [{"parts": parts}],
                        "generationConfig": {
                            "temperature": 0.25,
                            "maxOutputTokens": 2400,
                            "responseMimeType": "application/json",
                        },
                    },
                )
                if resp.status_code != 200:
                    last_exc = RuntimeError(f"Gemini {resp.status_code}: {resp.text[:200]}")
                    continue
                candidates = resp.json().get("candidates") or []
                if not candidates:
                    continue
                raw_txt = "".join(
                    str(p.get("text", ""))
                    for p in (candidates[0].get("content", {}).get("parts") or [])
                    if isinstance(p, dict)
                )
                parsed = json.loads(_strip_fences(raw_txt))
                result = ReelsQuizResponse.model_validate(
                    {
                        "quiz_id": f"rqz_{cache_key[:10]}",
                        "playback_ids": pb_ids,
                        "topics": [str(t) for t in parsed.get("topics", [])][:3],
                        "questions": parsed.get("questions", []),
                    }
                )
                _REELS_QUIZ_CACHE[cache_key] = result
                while len(_REELS_QUIZ_CACHE) > _QUIZ_CACHE_MAX:
                    _REELS_QUIZ_CACHE.popitem(last=False)
                return result
            except Exception as exc:
                last_exc = exc
                continue

    raise HTTPException(status_code=502, detail=f"Failed to build Trick Bits quiz: {last_exc}")
