"""Pydantic schemas for Friend Mock rooms, Gmail collaboration invites, leaderboard & comparisons."""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.auth import ValidatedEmail
from app.schemas.mocks import MockAnswerSubmission, MockQuestionItem


class CreateFriendMockRequest(BaseModel):
    title: str = Field(default="JEE Friend Mock", min_length=2, max_length=80)
    subject: str = Field(default="All")  # All | Physics | Chemistry | Mathematics
    question_count: int = Field(default=15, ge=3, le=75)
    duration_minutes: Optional[int] = Field(default=None, ge=5, le=180)
    invitee_emails: List[ValidatedEmail] = Field(default_factory=list)


class InviteRecord(BaseModel):
    id: UUID
    room_id: UUID
    room_title: str
    subject: str
    question_count: int
    duration_minutes: int
    inviter_username: str
    invitee_email: str
    invite_token: str
    invite_url: str
    status: str
    email_delivered: bool = False
    sent_at: Optional[datetime] = None


class ParticipantStatus(BaseModel):
    user_id: UUID
    username: str
    email: str
    is_host: bool
    status: str
    score: float = 0.0
    accuracy: float = 0.0
    total_time_seconds: int = 0
    correct_count: int = 0
    wrong_count: int = 0
    unattempted_count: int = 0
    submitted_at: Optional[datetime] = None


class RoomSummary(BaseModel):
    id: UUID
    room_code: str
    title: str
    subject: str
    question_count: int
    duration_minutes: int
    status: str
    host_user_id: UUID
    host_username: str
    is_host: bool
    my_status: str
    participant_count: int
    submitted_count: int
    starts_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class FriendMockOverviewResponse(BaseModel):
    incoming_invites: List[InviteRecord]
    rooms: List[RoomSummary]


class FriendMockRoomDetail(BaseModel):
    room: RoomSummary
    participants: List[ParticipantStatus]
    invites: List[InviteRecord]
    questions: List[MockQuestionItem] = Field(default_factory=list)


class FriendMockSubmitRequest(BaseModel):
    total_time_seconds: int = Field(default=0, ge=0)
    answers: List[MockAnswerSubmission] = Field(default_factory=list)


class SubjectScoreSummary(BaseModel):
    subject: str
    score: float
    max_score: float
    accuracy: float
    correct: int
    wrong: int
    unattempted: int


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: UUID
    username: str
    is_host: bool
    status: str
    score: float
    max_score: float
    accuracy: float
    correct_count: int
    wrong_count: int
    unattempted_count: int
    total_time_seconds: int
    subject_breakdown: List[SubjectScoreSummary] = Field(default_factory=list)


class SubjectComparisonItem(BaseModel):
    subject: str
    my_score: float
    my_accuracy: float
    group_avg_score: float
    top_score: float
    max_score: float


class PeerComparisonItem(BaseModel):
    peer_user_id: UUID
    peer_username: str
    peer_score: float
    peer_accuracy: float
    peer_time_seconds: int
    score_diff: float
    accuracy_diff: float
    time_diff_seconds: int
    summary_note: str


class StudentComparisonReport(BaseModel):
    my_rank: int
    total_participants: int
    my_score: float
    max_score: float
    my_accuracy: float
    my_time_seconds: int
    group_avg_score: float
    group_avg_accuracy: float
    group_avg_time_seconds: float
    subject_comparisons: List[SubjectComparisonItem]
    peer_comparisons: List[PeerComparisonItem]


class FriendMockResultsResponse(BaseModel):
    room: RoomSummary
    all_submitted: bool
    submitted_count: int
    total_participants: int
    leaderboard: List[LeaderboardEntry]
    my_comparison: Optional[StudentComparisonReport] = None
