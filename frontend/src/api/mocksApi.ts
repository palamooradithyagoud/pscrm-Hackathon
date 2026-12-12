import { apiUrl } from './apiClient';
import { FailureTag } from './practiceApi';

export type SubjectName = 'Physics' | 'Chemistry' | 'Mathematics';

export interface MockGeneratePayload {
  mode: 'shift' | 'custom';
  subjects: SubjectName[];
  questions_per_subject: number;
  difficulty?: string | null;
  question_type?: string | null;
  year?: number | null;
  history_filter?: 'all' | 'unattempted' | 'attempted' | 'previously_wrong';
  include_ids?: string[] | null;
  exclude_ids?: string[] | null;
  duration_minutes?: number | null;
}

export interface MockQuestionItem {
  id: string;
  subject: string;
  chapter: string;
  topic: string;
  year: number | null;
  shift: string | null;
  difficulty: string;
  question_type: 'MCQ' | 'NUMERICAL';
  expected_time_seconds: number;
  marks_correct: number;
  marks_incorrect: number;
  content_latex: string;
  options_json: Record<string, string> | null;
  image_url: string | null;
}

export interface MockGenerateResponse {
  mock_test_id: string;
  attempt_id: string;
  title: string;
  mode: string;
  subjects: string[];
  duration_minutes: number;
  started_at: string;
  total_questions: number;
  questions: MockQuestionItem[];
}

export interface MockAnswerSubmission {
  question_id: string;
  selected_answer: string | null;
  time_spent_seconds: number;
}

export interface MockQuestionDiagnostic {
  question_id: string;
  subject: string;
  chapter: string;
  topic: string;
  year: number | null;
  difficulty: string;
  question_type: 'MCQ' | 'NUMERICAL';
  content_latex: string;
  options_json: Record<string, string> | null;
  image_url: string | null;
  selected_answer: string | null;
  correct_answer: string;
  is_correct: boolean | null;
  marks_awarded: number;
  time_spent_seconds: number;
  expected_time_seconds: number;
  behavior_tag: string | null;
  solution_latex: string | null;
}

export interface BehavioralSummary {
  mastered: number;
  time_sink: number;
  impulsive_guess: number;
  conceptual_trap: number;
  skipped: number;
  stamina_drop: boolean;
  first_third_accuracy: number | null;
  final_third_accuracy: number | null;
}

export interface SubjectProgress {
  subject: string;
  total: number;
  correct: number;
  incorrect: number;
  skipped: number;
  score: number;
  accuracy: number;
  avg_time_seconds: number;
}

export interface ChapterFocusItem {
  subject: string;
  chapter: string;
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number;
  avg_time_seconds: number;
  mastery_score: number;
  mastery_tier: string;
  recommendation: string;
}

export interface ProgressReport {
  subject_breakdown: SubjectProgress[];
  weak_areas: ChapterFocusItem[];
  action_plan: string[];
}

export interface MockSubmitResponse {
  attempt_id: string;
  mock_test_id: string;
  score: number;
  max_score: number;
  accuracy: number;
  correct_count: number;
  incorrect_count: number;
  skipped_count: number;
  total_time_seconds: number;
  submitted_at: string;
  diagnostics: BehavioralSummary;
  progress_report: ProgressReport;
  questions: MockQuestionDiagnostic[];
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), init);
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(txt || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function generateMockTest(payload: MockGeneratePayload): Promise<MockGenerateResponse> {
  return fetchJson<MockGenerateResponse>('/api/mocks/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function submitMockTest(
  attemptId: string,
  answers: MockAnswerSubmission[],
  totalTimeSeconds: number,
): Promise<MockSubmitResponse> {
  return fetchJson<MockSubmitResponse>(`/api/mocks/${attemptId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, total_time_seconds: totalTimeSeconds }),
  });
}

export async function startMistakeReplay(attemptId: string): Promise<MockGenerateResponse> {
  return fetchJson<MockGenerateResponse>(`/api/mocks/${attemptId}/mistake-replay`, {
    method: 'POST',
  });
}

export type { FailureTag };
