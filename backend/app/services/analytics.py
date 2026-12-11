"""Deterministic telemetry & behavioral diagnostics (Zero LLM cost)."""

EMA_ALPHA = 0.25
INITIAL_MASTERY = 0.50


def compute_ema_mastery(
    old_mastery: float,
    is_correct: bool,
    time_spent_seconds: int,
    expected_time_seconds: int,
) -> float:
    """Update topic_mastery.mastery_score using Exponential Moving Average (EMA)."""
    if not is_correct:
        attempt_score = 0.0
    elif expected_time_seconds > 0 and time_spent_seconds > 2 * expected_time_seconds:
        attempt_score = 0.85
    else:
        attempt_score = 1.0

    return round((1.0 - EMA_ALPHA) * old_mastery + EMA_ALPHA * attempt_score, 4)


def classify_mastery_tier(mastery_score: float) -> str:
    """Classify mastery score into Weak (<0.45), Moderate (0.45-0.75), or Strong (>0.75)."""
    if mastery_score < 0.45:
        return "Weak"
    if mastery_score <= 0.75:
        return "Moderate"
    return "Strong"


def classify_behavior_tag(
    is_correct: bool,
    time_spent_seconds: int,
    expected_time_seconds: int,
) -> str | None:
    """Classify an individual question attempt into a deterministic behavioral bucket."""
    if is_correct:
        if expected_time_seconds > 0 and time_spent_seconds > 2 * expected_time_seconds:
            return "Time Sink"
        if expected_time_seconds == 0 or time_spent_seconds <= expected_time_seconds:
            return "Mastered"
        return "Mastered"

    if time_spent_seconds < 15:
        return "Impulsive Guess"
    if time_spent_seconds > 120:
        return "Conceptual Trap"
    return None
