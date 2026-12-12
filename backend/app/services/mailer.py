"""Email delivery helper for OTP verification and GitHub-style Friend Mock invites."""

from __future__ import annotations

import asyncio
import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _send_smtp_sync(to_email: str, subject: str, html_body: str, text_body: str) -> None:
    cfg = get_settings()
    msg = EmailMessage()
    sender = cfg.SMTP_FROM_EMAIL.strip() or cfg.SMTP_USER.strip()
    msg["Subject"] = subject
    msg["From"] = f"RankUp <{sender}>"
    msg["To"] = to_email
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(cfg.SMTP_HOST.strip(), cfg.SMTP_PORT, timeout=15) as server:
        server.starttls()
        server.login(cfg.SMTP_USER.strip(), cfg.SMTP_PASSWORD.replace(" ", "").strip())
        server.send_message(msg)


async def send_email(to_email: str, subject: str, html_body: str, text_body: str) -> bool:
    """Send an email via Gmail SMTP if configured; otherwise log for local dev and return False."""
    cfg = get_settings()
    if not (cfg.SMTP_USER.strip() and cfg.SMTP_PASSWORD.strip()):
        logger.info("[DEV MAIL PREVIEW] To=%s | Subject=%s | Body=%s", to_email, subject, text_body)
        return False

    try:
        await asyncio.to_thread(_send_smtp_sync, to_email, subject, html_body, text_body)
        return True
    except Exception as exc:
        logger.warning("SMTP send failed for %s: %s", to_email, exc)
        return False


async def send_otp_email(to_email: str, username: str, otp_code: str) -> bool:
    subject = f"Your RankUp verification code: {otp_code}"
    text_body = (
        f"Hi {username},\n\n"
        f"Your RankUp email verification code is: {otp_code}\n"
        f"This code expires in 10 minutes.\n\n"
        f"— RankUp"
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
      <h2 style="margin: 0 0 12px; color: #0f172a;">Verify your RankUp email</h2>
      <p style="color: #475569; font-size: 14px;">Hi <strong>{username}</strong>, enter this 6-digit code to finish signing in:</p>
      <div style="margin: 20px 0; padding: 14px 20px; background: #fef08a; border: 2px solid #171717; border-radius: 12px; font-size: 28px; font-weight: 800; letter-spacing: 6px; text-align: center; color: #171717;">
        {otp_code}
      </div>
      <p style="color: #64748b; font-size: 12px; margin: 0;">This code expires in 10 minutes.</p>
    </div>
    """
    return await send_email(to_email, subject, html_body, text_body)


async def send_friend_mock_invite_email(
    to_email: str,
    inviter_username: str,
    room_title: str,
    subject_label: str,
    question_count: int,
    duration_minutes: int,
    invite_url: str,
) -> bool:
    subject = f"{inviter_username} invited you to a Friend Mock: {room_title}"
    text_body = (
        f"Hi,\n\n"
        f"{inviter_username} has invited you to take a live JEE Friend Mock Test together on RankUp.\n\n"
        f"Test: {room_title}\n"
        f"Subject: {subject_label}\n"
        f"Questions: {question_count} | Duration: {duration_minutes} mins\n\n"
        f"Accept & Join Invitation: {invite_url}\n\n"
        f"Note: The host ({inviter_username}) will start the test once everyone joins.\n"
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; color: #db2777; text-transform: uppercase;">RankUp Friend Mock Invitation</p>
      <h2 style="margin: 0 0 12px; color: #0f172a;">{inviter_username} invited you to collaborate on a Mock Test</h2>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin-bottom: 20px; font-size: 14px; color: #334155;">
        <div><strong>Mock:</strong> {room_title}</div>
        <div><strong>Subject:</strong> {subject_label}</div>
        <div><strong>Paper:</strong> {question_count} Questions · {duration_minutes} mins</div>
      </div>
      <a href="{invite_url}" style="display: inline-block; background: #171717; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 22px; border-radius: 999px;">
        Accept &amp; Join Friend Mock →
      </a>
      <p style="color: #64748b; font-size: 12px; margin-top: 18px;">
        Or copy this link into your browser:<br />
        <a href="{invite_url}" style="color: #2563eb;">{invite_url}</a>
      </p>
    </div>
    """
    return await send_email(to_email, subject, html_body, text_body)
