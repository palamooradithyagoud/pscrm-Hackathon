import { getAuthHeaders } from './authApi';
import { MockQuestionItem } from './mocksApi';

const apiUrl = (path: string) => `/api${path}`;

export interface FriendMockAnswerSubmission {
  question_id: string;
  selected_answer: string | null;
  time_spent_seconds: number;
}

export interface InviteRecord {
  id: string;
  room_id: string;
  room_title: string;
  subject: string;
  question_count: number;
  duration_minutes: number;
  inviter_username: string;
  invitee_email: string;
  invite_token: string;
  invite_url: string;
  status: 'pending' | 'accepted' | 'declined' | string;
  email_delivered?: boolean;
  sent_at?: string;
}

export interface ParticipantStatus {
  user_id: string;
  username: string;
  email: string;
  is_host: boolean;
  status: 'joined' | 'in_progress' | 'submitted' | string;
  score: number;
  accuracy: number;
  total_time_seconds: number;
  correct_count: number;
  wrong_count: number;
  unattempted_count: number;
  submitted_at?: string;
}

export interface RoomSummary {
  id: string;
  room_code: string;
  title: string;
  subject: string;
  question_count: number;
  duration_minutes: number;
  status: 'lobby' | 'active' | 'completed' | string;
  host_user_id: string;
  host_username: string;
  is_host: boolean;
  my_status: string;
  participant_count: number;
  submitted_count: number;
  starts_at?: string;
  created_at?: string;
}

export interface FriendMockOverview {
  incoming_invites: InviteRecord[];
  rooms: RoomSummary[];
}

export interface FriendMockRoomDetail {
  room: RoomSummary;
  participants: ParticipantStatus[];
  invites: InviteRecord[];
  questions: MockQuestionItem[];
}

export interface SubjectScoreSummary {
  subject: string;
  score: number;
  max_score: number;
  accuracy: number;
  correct: number;
  wrong: number;
  unattempted: number;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  username: string;
  is_host: boolean;
  status: string;
  score: number;
  max_score: number;
  accuracy: number;
  correct_count: number;
  wrong_count: number;
  unattempted_count: number;
  total_time_seconds: number;
  subject_breakdown: SubjectScoreSummary[];
}

export interface SubjectComparisonItem {
  subject: string;
  my_score: number;
  my_accuracy: number;
  group_avg_score: number;
  top_score: number;
  max_score: number;
}

export interface PeerComparisonItem {
  peer_user_id: string;
  peer_username: string;
  peer_score: number;
  peer_accuracy: number;
  peer_time_seconds: number;
  score_diff: number;
  accuracy_diff: number;
  time_diff_seconds: number;
  summary_note: string;
}

export interface StudentComparisonReport {
  my_rank: number;
  total_participants: number;
  my_score: number;
  max_score: number;
  my_accuracy: number;
  my_time_seconds: number;
  group_avg_score: number;
  group_avg_accuracy: number;
  group_avg_time_seconds: number;
  subject_comparisons: SubjectComparisonItem[];
  peer_comparisons: PeerComparisonItem[];
}

export interface FriendMockResultsResponse {
  room: RoomSummary;
  all_submitted: boolean;
  submitted_count: number;
  total_participants: number;
  leaderboard: LeaderboardEntry[];
  my_comparison: StudentComparisonReport | null;
}

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchFriendMockOverview(): Promise<FriendMockOverview> {
  return authFetch<FriendMockOverview>('/friend-mocks/overview');
}

export function createFriendMockRoom(payload: {
  title: string;
  subject: string;
  question_count: number;
  duration_minutes?: number;
  invitee_emails: string[];
}): Promise<FriendMockRoomDetail> {
  return authFetch<FriendMockRoomDetail>('/friend-mocks/rooms', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function acceptFriendMockInvite(token: string): Promise<{ room_id: string; status: string }> {
  return authFetch<{ room_id: string; status: string }>(`/friend-mocks/invites/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
  });
}

export function declineFriendMockInvite(token: string): Promise<{ status: string }> {
  return authFetch<{ status: string }>(`/friend-mocks/invites/${encodeURIComponent(token)}/decline`, {
    method: 'POST',
  });
}

export function fetchFriendMockRoom(roomId: string): Promise<FriendMockRoomDetail> {
  return authFetch<FriendMockRoomDetail>(`/friend-mocks/rooms/${roomId}`);
}

export function startFriendMockRoom(roomId: string): Promise<FriendMockRoomDetail> {
  return authFetch<FriendMockRoomDetail>(`/friend-mocks/rooms/${roomId}/start`, {
    method: 'POST',
  });
}

export function submitFriendMockRoom(
  roomId: string,
  payload: { total_time_seconds: number; answers: FriendMockAnswerSubmission[] },
): Promise<FriendMockResultsResponse> {
  return authFetch<FriendMockResultsResponse>(`/friend-mocks/rooms/${roomId}/submit`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchFriendMockResults(roomId: string): Promise<FriendMockResultsResponse> {
  return authFetch<FriendMockResultsResponse>(`/friend-mocks/rooms/${roomId}/results`);
}
