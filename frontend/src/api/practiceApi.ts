import { apiUrl } from './apiClient';

export interface TopicOption {
  topic: string;
  count: number;
}

export interface ChapterNode {
  chapter: string;
  count: number;
  year_counts?: Record<string, number>;
  year_avg_per_shift?: Record<string, number>;
  topics: TopicOption[];
}

export interface SubjectNode {
  subject: string;
  count: number;
  chapters: ChapterNode[];
}

export interface ChapterYearTrend {
  year: number;
  shifts: number;
  total: number;
  mcq: number;
  numerical: number;
  avg_per_shift: number;
}

export interface PracticeFiltersResponse {
  exam_code: string;
  total_questions: number;
  years: number[];
  difficulties: string[];
  question_types: string[];
  subjects: SubjectNode[];
}

export interface QuestionItem {
  id: string;
  exam_code: string;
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
  hint: string | null;
  repeat_frequency: number;
  video_solution_url?: string | null;
}

export interface PaginatedQuestionsResponse {
  total: number;
  limit: number;
  offset: number;
  order_applied: string;
  items: QuestionItem[];
}

export interface CheckAnswerResponse {
  question_id: string;
  is_correct: boolean;
  correct_answer: string;
  marks_awarded: number;
  solution_latex: string | null;
  video_solution_url: string | null;
}

export type FailureTag =
  | 'Concept Gap'
  | 'Formula Forgot'
  | 'Calculation / Silly Mistake'
  | 'Time Trap';

export interface DoubtCounts {
  total: number;
  unresolved: number;
  reviewed: number;
  cleared: number;
  due_today: number;
}

export interface DoubtItem {
  doubt_id: string;
  question_id: string;
  status: 'unresolved' | 'reviewed' | 'cleared';
  failure_tag: FailureTag;
  student_note: string | null;
  review_streak: number;
  next_review_at: string;
  created_at: string;
  updated_at: string;
  exam_code: string;
  subject: string;
  chapter: string;
  topic: string;
  year: number | null;
  shift: string | null;
  difficulty: string;
  question_type: 'MCQ' | 'NUMERICAL';
  content_latex: string;
  options_json: Record<string, string> | null;
  image_url: string | null;
  solution_latex: string | null;
}

export interface DoubtFiltersResponse {
  counts: DoubtCounts;
  years: number[];
  difficulties: string[];
  question_types: string[];
  failure_tags: string[];
  subjects: SubjectNode[];
}

export interface PaginatedDoubtsResponse {
  total: number;
  limit: number;
  offset: number;
  order_applied: string;
  counts: DoubtCounts;
  items: DoubtItem[];
}

export interface DoubtReviewResponse {
  doubt_id: string;
  question_id: string;
  is_correct: boolean;
  correct_answer: string;
  status: 'unresolved' | 'reviewed' | 'cleared';
  review_streak: number;
  next_review_at: string;
  solution_latex: string | null;
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(url), init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function getPracticeFilters(): Promise<PracticeFiltersResponse> {
  return fetchJson<PracticeFiltersResponse>('/api/pyqs/filters?exam=JEE_MAIN');
}

export interface ChapterSummaryResponse {
  exam_code: string;
  subject: string;
  chapter: string;
  total_questions: number;
  year_counts: Record<string, number>;
  year_avg_per_shift: Record<string, number>;
  mcq_count: number;
  numerical_count: number;
  topics: TopicOption[];
  trends: ChapterYearTrend[];
}

export async function getChapterSummary(
  subject: string,
  chapter: string,
): Promise<ChapterSummaryResponse> {
  const qs = new URLSearchParams({ exam: 'JEE_MAIN', subject, chapter });
  return fetchJson<ChapterSummaryResponse>(`/api/pyqs/chapter-summary?${qs.toString()}`);
}

export async function getPracticeQuestions(params: URLSearchParams): Promise<PaginatedQuestionsResponse> {
  return fetchJson<PaginatedQuestionsResponse>(`/api/pyqs?${params.toString()}`);
}

export async function checkPracticeAnswer(
  questionId: string,
  selectedAnswer: string,
): Promise<CheckAnswerResponse> {
  const qs = new URLSearchParams({ question_id: questionId, selected_answer: selectedAnswer });
  return fetchJson<CheckAnswerResponse>(`/api/pyqs/check?${qs.toString()}`, { method: 'POST' });
}

export async function getDoubtQuestionIds(): Promise<string[]> {
  const data = await fetchJson<{ question_ids: string[] }>('/api/doubts/ids');
  return data.question_ids;
}

export async function addToDoubtQueue(
  questionId: string,
  failureTag: FailureTag,
): Promise<DoubtItem> {
  return fetchJson<DoubtItem>('/api/doubts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question_id: questionId, failure_tag: failureTag }),
  });
}

export async function getDoubtFilters(): Promise<DoubtFiltersResponse> {
  return fetchJson<DoubtFiltersResponse>('/api/doubts/filters?exam=JEE_MAIN');
}

export async function getDoubts(params: URLSearchParams): Promise<PaginatedDoubtsResponse> {
  return fetchJson<PaginatedDoubtsResponse>(`/api/doubts?${params.toString()}`);
}

export async function reviewDoubt(
  doubtId: string,
  selectedAnswer: string,
): Promise<DoubtReviewResponse> {
  return fetchJson<DoubtReviewResponse>(`/api/doubts/${doubtId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ selected_answer: selectedAnswer, time_spent_seconds: 0 }),
  });
}

export async function removeDoubt(doubtId: string): Promise<void> {
  await fetchJson(`/api/doubts/${doubtId}`, { method: 'DELETE' });
}
