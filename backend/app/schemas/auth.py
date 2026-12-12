"""Pydantic schemas for lightweight Email + Username OTP authentication."""

from __future__ import annotations

import re
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, Field

_EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def validate_email_str(v: str) -> str:
    cleaned = v.strip().lower()
    if not _EMAIL_RE.match(cleaned):
        raise ValueError("Please enter a valid email address.")
    return cleaned


ValidatedEmail = Annotated[str, AfterValidator(validate_email_str)]


class RequestOtpPayload(BaseModel):
    email: ValidatedEmail
    username: str = Field(..., min_length=2, max_length=40)


class RequestOtpResponse(BaseModel):
    message: str
    email: str
    expires_in_seconds: int
    email_delivered: bool
    dev_otp: str | None = None


class VerifyOtpPayload(BaseModel):
    email: ValidatedEmail
    username: str = Field(..., min_length=2, max_length=40)
    otp_code: str = Field(..., min_length=4, max_length=8)


class UserProfile(BaseModel):
    user_id: UUID
    email: str
    username: str
    email_verified: bool = True


class VerifyOtpResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile
