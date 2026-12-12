"""On-demand Gemini API visual & animation SVG generator with caching and XSS sanitization."""

from __future__ import annotations

import hashlib
import json
import re
from collections import OrderedDict
from typing import Any

import httpx

from app.core.config import get_settings

_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
_CACHE_MAX = 128
_SVG_CACHE: OrderedDict[str, str] = OrderedDict()

_SVG_BLOCK_RE = re.compile(r"<svg\b[\s\S]*?</svg>", re.IGNORECASE)
_UNSAFE_TAGS_RE = re.compile(
    r"<\s*(script|foreignObject|iframe|object|embed|meta|link)\b[^>]*>[\s\S]*?<\s*/\s*\1\s*>|"
    r"<\s*(script|foreignObject|iframe|object|embed|meta|link)\b[^>]*/?>",
    re.IGNORECASE,
)
_EVENT_ATTR_RE = re.compile(r"\s+on[a-z]+\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+)", re.IGNORECASE)
_JS_URI_RE = re.compile(r"(?:href|xlink:href|src)\s*=\s*([\"'])\s*javascript:[^\"']*\1", re.IGNORECASE)
_PRIMITIVE_RE = re.compile(r"<(?:path|circle|rect|line|ellipse|polygon|polyline)\b", re.IGNORECASE)
_ANIM_TAG_RE = re.compile(r"<(?:animate|animateMotion|animateTransform)\b|@keyframes", re.IGNORECASE)


def sanitize_gemini_svg(raw_text: str, *, require_animation: bool = False) -> str | None:
    """Validate and sanitize Gemini SVG markup for safe inline DOM rendering."""
    if not raw_text:
        return None
    cleaned = re.sub(r"^```(?:svg|xml|html)?\s*", "", raw_text.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()

    match = _SVG_BLOCK_RE.search(cleaned)
    if not match:
        return None

    svg = match.group(0).strip()
    svg = _UNSAFE_TAGS_RE.sub("", svg)
    svg = _EVENT_ATTR_RE.sub("", svg)
    svg = _JS_URI_RE.sub("", svg)

    if not _PRIMITIVE_RE.search(svg):
        return None
    if require_animation and not _ANIM_TAG_RE.search(svg):
        return None

    open_tag, rest = svg.split(">", 1)
    if "viewBox=" not in open_tag:
        open_tag += ' viewBox="0 0 430 245"'
    open_tag = re.sub(r'\s+(?:width|height|class)\s*=\s*(?:"[^"]*"|\'[^\']*\')', "", open_tag, flags=re.IGNORECASE)
    return f'{open_tag} class="mv-visual-svg" width="100%" height="auto">{rest}'


async def _request_gemini_svg(prompt_text: str, api_key: str, models: list[str]) -> str | None:
    async with httpx.AsyncClient(timeout=18.0) as client:
        for model_name in models:
            if not model_name:
                continue
            url = f"{_GEMINI_API_BASE}/{model_name}:generateContent"
            try:
                resp = await client.post(
                    url,
                    params={"key": api_key},
                    json={
                        "contents": [{"parts": [{"text": prompt_text}]}],
                        "generationConfig": {
                            "temperature": 0.2,
                            "maxOutputTokens": 4096,
                        },
                    },
                )
                if resp.status_code != 200:
                    continue
                candidates = resp.json().get("candidates") or []
                if not candidates:
                    continue
                parts = candidates[0].get("content", {}).get("parts") or []
                txt = "".join(str(p.get("text", "")) for p in parts if isinstance(p, dict))
                if txt.strip():
                    return txt
            except Exception:
                continue
    return None


def _build_visual_prompt(topic: str, block_dict: dict[str, Any]) -> str:
    visual_kind = str(block_dict.get("visual_kind") or "diagram")
    caption = str(block_dict.get("caption") or "")
    hint = str(block_dict.get("prompt_hint") or block_dict.get("alt_text") or caption)

    if visual_kind == "animation":
        behavior = (
            "MUST include smooth continuous native SVG SMIL animation (<animateMotion>, <animate>, or <animateTransform>) "
            'with dur="4.2s" and repeatCount="indefinite" so Play/Pause/Replay/Static Frame DOM controls work.'
        )
    elif visual_kind == "comparison":
        behavior = "Use a crisp side-by-side comparison chart / aligned comparison diagram (static, zero animation)."
    else:
        behavior = "Use a crisp static labeled schematic diagram with <defs><marker> arrowheads, clean vector labels, and high contrast."

    return f"""Output ONLY raw valid SVG markup (no markdown fences, no commentary, no <script>).

Topic: {topic}
Visual Kind: {visual_kind}
What to illustrate: {hint}
Student caption: {caption}

DESIGN RULES:
1. Root element: <svg viewBox="0 0 430 245" xmlns="http://www.w3.org/2000/svg">.
2. Light #fcfcfd background, crisp textbook sans-serif labels (10.5px-12px font-size, dark slate #0f172a, blue #0284c7, magenta #db2777, indigo #4f46e5, green #16a34a accents).
3. Keep all labels comfortably inside x=14..416 and y=14..232 with zero overlap. Use readable Unicode math symbols (θ, Δ, μ, π, →) cleanly — no raw LaTeX backslashes inside SVG text.
4. {behavior}
"""


async def generate_cached_gemini_svg(topic: str, block_dict: dict[str, Any]) -> str | None:
    """Synthesize or retrieve cached Gemini SVG markup for a dynamic visual block."""
    settings = get_settings()
    api_key = settings.GEMINI_API_KEY.strip()
    if not api_key:
        return None

    visual_kind = str(block_dict.get("visual_kind") or "diagram")
    require_anim = visual_kind == "animation"

    cache_key = hashlib.sha256(
        json.dumps(
            {
                "topic": topic.strip().lower()[:140],
                "kind": visual_kind,
                "hint": str(block_dict.get("prompt_hint") or "").strip()[:220],
                "caption": str(block_dict.get("caption") or "").strip()[:220],
            },
            sort_keys=True,
        ).encode("utf-8")
    ).hexdigest()

    cached = _SVG_CACHE.get(cache_key)
    if cached:
        _SVG_CACHE.move_to_end(cache_key)
        return cached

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
    raw = await _request_gemini_svg(_build_visual_prompt(topic, block_dict), api_key=api_key, models=models)
    if not raw:
        return None

    sanitized = sanitize_gemini_svg(raw, require_animation=require_anim)
    if sanitized:
        _SVG_CACHE[cache_key] = sanitized
        while len(_SVG_CACHE) > _CACHE_MAX:
            _SVG_CACHE.popitem(last=False)
    return sanitized
