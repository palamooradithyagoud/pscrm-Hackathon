"""Lightweight Email + Username OTP authentication and signed session tokens."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import secrets
import time
from datetime import datetime, timedelta, timezone
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.schemas.auth import (
    RequestOtpPayload,
    RequestOtpResponse,
    UserProfile,
    VerifyOtpPayload,
    VerifyOtpResponse,
)
from app.services.mailer import send_otp_email

router = APIRouter(prefix="/auth", tags=["Auth"])
logger = logging.getLogger(__name__)

OTP_TTL_SECONDS = 600
TOKEN_TTL_SECONDS = 60 * 60 * 24 * 14  # 14 days


def _b64encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64decode(raw: str) -> bytes:
    pad = "=" * (-len(raw) % 4)
    return base64.urlsafe_b64decode((raw + pad).encode("ascii"))


def create_access_token(user: UserProfile) -> str:
    cfg = get_settings()
    payload = {
        "sub": str(user.user_id),
        "email": user.email,
        "username": user.username,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    body = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = _b64encode(
        hmac.new(cfg.AUTH_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
    )
    return f"{body}.{sig}"


def decode_access_token(token: str) -> UserProfile:
    cfg = get_settings()
    try:
        body, sig = token.split(".", 1)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid session token") from exc

    expected_sig = _b64encode(
        hmac.new(cfg.AUTH_SECRET.encode("utf-8"), body.encode("ascii"), hashlib.sha256).digest()
    )
    if not hmac.compare_digest(sig, expected_sig):
        raise HTTPException(status_code=401, detail="Invalid session signature")

    try:
        payload = json.loads(_b64decode(body).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Malformed session token") from exc

    if int(payload.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=401, detail="Session expired, please log in again")

    return UserProfile(
        user_id=UUID(payload["sub"]),
        email=str(payload["email"]),
        username=str(payload["username"]),
        email_verified=True,
    )


async def get_current_user(authorization: str | None = Header(default=None)) -> UserProfile:
    """Require a valid Bearer session token."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    token = authorization.split(" ", 1)[1].strip()
    return decode_access_token(token)


@router.post("/request-otp", response_model=RequestOtpResponse)
async def request_otp(
    payload: RequestOtpPayload,
    db: AsyncSession = Depends(get_db),
) -> RequestOtpResponse:
    """Generate and email a 6-digit verification code via Gmail SMTP or Supabase Auth."""
    email = payload.email.strip().lower()
    username = payload.username.strip()
    if len(username) < 2:
        raise HTTPException(status_code=400, detail="Username must be at least 2 characters.")

    cfg = get_settings()

    # 1) Prefer custom Gmail SMTP if configured
    if cfg.SMTP_USER.strip() and cfg.SMTP_PASSWORD.strip():
        otp_code = f"{secrets.randbelow(900000) + 100000}"
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS)
        await db.execute(
            text(
                """
                INSERT INTO email_verifications (email, username, otp_code, expires_at)
                VALUES (:email, :username, :otp_code, :expires_at)
                """
            ),
            {"email": email, "username": username, "otp_code": otp_code, "expires_at": expires_at},
        )
        await db.commit()
        delivered = await send_otp_email(email, username, otp_code)
        if delivered:
            return RequestOtpResponse(
                message=f"Verification code sent to {email}.",
                email=email,
                expires_in_seconds=OTP_TTL_SECONDS,
                email_delivered=True,
                dev_otp=None,
            )

    # 2) Use Supabase Auth Email OTP (already configured in backend/.env)
    if cfg.SUPABASE_URL.strip() and cfg.SUPABASE_ANON_KEY.strip():
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                sb_res = await client.post(
                    f"{cfg.SUPABASE_URL.rstrip('/')}/auth/v1/otp",
                    headers={
                        "apikey": cfg.SUPABASE_ANON_KEY.strip(),
                        "Content-Type": "application/json",
                    },
                    json={"email": email, "create_user": True},
                )
            if sb_res.status_code in (200, 201):
                return RequestOtpResponse(
                    message=f"Verification code sent to {email}. Check your Gmail inbox (and Spam).",
                    email=email,
                    expires_in_seconds=OTP_TTL_SECONDS,
                    email_delivered=True,
                    dev_otp=None,
                )
            logger.warning("Supabase OTP returned %s: %s", sb_res.status_code, sb_res.text)
        except Exception as exc:
            logger.warning("Supabase OTP failed for %s: %s", email, exc)

    # 3) Local dev preview fallback
    otp_code = f"{secrets.randbelow(900000) + 100000}"
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=OTP_TTL_SECONDS)
    await db.execute(
        text(
            """
            INSERT INTO email_verifications (email, username, otp_code, expires_at)
            VALUES (:email, :username, :otp_code, :expires_at)
            """
        ),
        {"email": email, "username": username, "otp_code": otp_code, "expires_at": expires_at},
    )
    await db.commit()

    return RequestOtpResponse(
        message=f"Verification code generated for {email} (SMTP/Supabase rate-limited — use preview code).",
        email=email,
        expires_in_seconds=OTP_TTL_SECONDS,
        email_delivered=False,
        dev_otp=otp_code if cfg.DEBUG else None,
    )


@router.post("/verify-otp", response_model=VerifyOtpResponse)
async def verify_otp(
    payload: VerifyOtpPayload,
    db: AsyncSession = Depends(get_db),
) -> VerifyOtpResponse:
    """Verify the 6-digit email OTP (via Supabase Auth or local OTP), upsert app_users, and issue a session token."""
    email = payload.email.strip().lower()
    username = payload.username.strip()
    code = payload.otp_code.strip()
    cfg = get_settings()

    verified = False

    # Check local OTP table first (used when SMTP or dev fallback issued the code)
    row = (
        await db.execute(
            text(
                """
                SELECT id, otp_code, expires_at, used_at
                FROM email_verifications
                WHERE LOWER(email) = :email
                ORDER BY created_at DESC
                LIMIT 1
                """
            ),
            {"email": email},
        )
    ).mappings().first()

    if (
        row
        and row["used_at"] is None
        and row["expires_at"] >= datetime.now(timezone.utc)
        and hmac.compare_digest(str(row["otp_code"]), code)
    ):
        await db.execute(
            text("UPDATE email_verifications SET used_at = NOW() WHERE id = :id"),
            {"id": row["id"]},
        )
        verified = True

    # Otherwise verify against Supabase Auth Email OTP
    if not verified and cfg.SUPABASE_URL.strip() and cfg.SUPABASE_ANON_KEY.strip():
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                sb_res = await client.post(
                    f"{cfg.SUPABASE_URL.rstrip('/')}/auth/v1/verify",
                    headers={
                        "apikey": cfg.SUPABASE_ANON_KEY.strip(),
                        "Content-Type": "application/json",
                    },
                    json={"email": email, "token": code, "type": "email"},
                )
            if sb_res.status_code == 200:
                verified = True
        except Exception as exc:
            logger.warning("Supabase OTP verify failed for %s: %s", email, exc)

    if not verified:
        raise HTTPException(status_code=400, detail="Incorrect or expired verification code.")

    user_row = (
        await db.execute(
            text(
                """
                INSERT INTO app_users (email, username, email_verified, last_login_at)
                VALUES (:email, :username, TRUE, NOW())
                ON CONFLICT (email) DO UPDATE
                SET username = EXCLUDED.username,
                    email_verified = TRUE,
                    last_login_at = NOW()
                RETURNING id, email, username, email_verified
                """
            ),
            {"email": email, "username": username},
        )
    ).mappings().first()
    await db.commit()

    profile = UserProfile(
        user_id=user_row["id"],
        email=str(user_row["email"]),
        username=str(user_row["username"]),
        email_verified=bool(user_row["email_verified"]),
    )
    return VerifyOtpResponse(access_token=create_access_token(profile), user=profile)


@router.get("/me", response_model=UserProfile)
async def get_me(current_user: UserProfile = Depends(get_current_user)) -> UserProfile:
    """Return the currently authenticated user profile."""
    return current_user
