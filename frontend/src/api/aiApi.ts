import { apiUrl } from './apiClient';
import { QuestionItem } from './practiceApi';

export interface SimilarPyqItem extends QuestionItem {
  score: number;
}

export interface StudyNoteItem {
  id: string;
  subject: string;
  booklet: string;
  file_name: string;
  page_start: number;
  page_end: number;
  section: string;
  content: string;
  score: number;
}

export interface AiStatusResponse {
  vector_configured: boolean;
  groq_configured: boolean;
  vector_count: number;
  pyq_vector_count?: number;
  study_material_vector_count?: number;
  dimension: number;
  model: string;
}

export interface ExplainQuestionResponse {
  question_id: string;
  mode: 'hint' | 'solution';
  content_markdown: string;
  model_used: string;
  related_pyqs: SimilarPyqItem[];
  related_notes?: StudyNoteItem[];
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface MentorCitation {
  file_name: string;
  page_label: string;
  coverage_note: string;
}

export interface MentorSymbolDefinition {
  symbol: string;
  meaning: string;
  unit: string;
}

export interface MentorExplanationBlock {
  type: 'explanation';
  title: string;
  content: string;
  citations: MentorCitation[];
}

export interface MentorEquationBlock {
  type: 'equation';
  label: string;
  latex: string;
  symbols: MentorSymbolDefinition[];
}

export interface MentorVisualBlock {
  type: 'visual';
  visual_id?: string | null;
  mode: 'asset' | 'renderer' | 'gemini_dynamic';
  visual_kind: 'diagram' | 'animation' | 'comparison';
  asset_id?: string | null;
  renderer?: string | null;
  params: Record<string, unknown>;
  caption: string;
  alt_text: string;
  asset_url?: string | null;
  static_asset_url?: string | null;
  prompt_hint?: string | null;
  svg_markup?: string | null;
  status?: 'pending' | 'ready' | 'fallback';
  visual_source?: 'asset' | 'renderer' | 'gemini';
}

export interface MentorInsightBlock {
  type: 'insight';
  title: string;
  jee_weightage: string;
  common_trap: string;
  key_takeaways: string[];
}

export interface MentorWorkedExampleBlock {
  type: 'worked_example';
  title: string;
  problem: string;
  steps: string[];
  final_answer: string;
}

export interface MentorQuizQuestion {
  id: string;
  category: 'concept' | 'application' | 'common_mistake';
  prompt: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
}

export interface MentorQuizBlock {
  type: 'quiz';
  title: string;
  questions: MentorQuizQuestion[];
}

export type MentorBlock =
  | MentorExplanationBlock
  | MentorEquationBlock
  | MentorVisualBlock
  | MentorInsightBlock
  | MentorWorkedExampleBlock
  | MentorQuizBlock;

export interface AskDoubtResponse {
  answer_markdown: string;
  model_used: string;
  related_pyqs: SimilarPyqItem[];
  related_notes?: StudyNoteItem[];
  mentor_blocks?: MentorBlock[];
}

export interface SemanticSearchResponse {
  query: string;
  items: SimilarPyqItem[];
}

export interface StudySearchResponse {
  query: string;
  items: StudyNoteItem[];
}

async function postAiJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(apiUrl(url), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `AI request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function getAiStatus(): Promise<AiStatusResponse> {
  const res = await fetch(apiUrl('/api/ai/status'));
  if (!res.ok) {
    throw new Error(`AI status failed (${res.status})`);
  }
  return res.json() as Promise<AiStatusResponse>;
}

export async function semanticSearchPyqs(
  query: string,
  subject?: string,
  topK = 5,
): Promise<SemanticSearchResponse> {
  return postAiJson<SemanticSearchResponse>('/api/ai/search', {
    query,
    subject: subject || null,
    top_k: topK,
  });
}

export async function searchStudyNotes(
  query: string,
  subject?: string,
  topK = 4,
): Promise<StudySearchResponse> {
  return postAiJson<StudySearchResponse>('/api/ai/notes/search', {
    query,
    subject: subject || null,
    top_k: topK,
  });
}

export async function getSimilarPyqs(
  questionId: string,
  topK = 3,
): Promise<SemanticSearchResponse> {
  return postAiJson<SemanticSearchResponse>('/api/ai/similar', {
    question_id: questionId,
    top_k: topK,
  });
}

export async function explainQuestion(
  questionId: string,
  mode: 'hint' | 'solution',
  userWrongAnswer?: string,
): Promise<ExplainQuestionResponse> {
  return postAiJson<ExplainQuestionResponse>('/api/ai/explain', {
    question_id: questionId,
    mode,
    user_wrong_answer: userWrongAnswer || null,
  });
}

export async function askAiDoubt(
  prompt: string,
  subject?: string,
  history: ChatTurn[] = [],
  topK = 4,
  model?: string,
  reasoningEffort: 'low' | 'medium' | 'high' = 'low',
): Promise<AskDoubtResponse> {
  return postAiJson<AskDoubtResponse>('/api/ai/ask', {
    prompt,
    subject: subject || null,
    top_k: topK,
    history,
    model: model || null,
    reasoning_effort: reasoningEffort,
  });
}

export interface AskDoubtStreamCallbacks {
  onSources?: (sources: { relatedPyqs: SimilarPyqItem[]; relatedNotes: StudyNoteItem[] }) => void;
  onLine?: (line: string) => void;
  onMentorBlock?: (block: MentorBlock) => void;
  onVisualReady?: (update: { visual_id: string; visual: MentorVisualBlock }) => void;
  onDone?: (modelUsed: string, answerMarkdown?: string) => void;
}

export async function askAiDoubtStream(
  prompt: string,
  history: ChatTurn[] = [],
  topK = 4,
  model?: string,
  reasoningEffort: 'low' | 'medium' | 'high' = 'low',
  callbacks: AskDoubtStreamCallbacks = {},
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(apiUrl('/api/ai/ask/stream'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      subject: null,
      top_k: topK,
      history,
      model: model || null,
      reasoning_effort: reasoningEffort,
    }),
    signal,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `AI stream failed (${res.status})`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Streaming is not supported in this browser.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  const dispatchFrame = (rawEvent: string) => {
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of rawEvent.split(/\r?\n/)) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;

    if (eventName === 'sources') {
      callbacks.onSources?.({
        relatedPyqs: (payload.related_pyqs as SimilarPyqItem[]) || [],
        relatedNotes: (payload.related_notes as StudyNoteItem[]) || [],
      });
    } else if (eventName === 'line') {
      callbacks.onLine?.(String(payload.line ?? ''));
    } else if (eventName === 'mentor_block') {
      if (payload.block && typeof payload.block === 'object') {
        callbacks.onMentorBlock?.(payload.block as MentorBlock);
      }
    } else if (eventName === 'visual_ready') {
      if (payload.visual && typeof payload.visual === 'object') {
        callbacks.onVisualReady?.({
          visual_id: String(payload.visual_id ?? ''),
          visual: payload.visual as MentorVisualBlock,
        });
      }
    } else if (eventName === 'done') {
      callbacks.onDone?.(
        String(payload.model_used ?? ''),
        typeof payload.answer_markdown === 'string' ? payload.answer_markdown : undefined,
      );
    } else if (eventName === 'error') {
      throw new Error(String(payload.detail || 'Stream error from Rankiee'));
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let splitIdx = buffer.search(/\r?\n\r?\n/);
    while (splitIdx !== -1) {
      const rawFrame = buffer.slice(0, splitIdx);
      const sepMatch = buffer.slice(splitIdx).match(/^\r?\n\r?\n/);
      buffer = buffer.slice(splitIdx + (sepMatch ? sepMatch[0].length : 2));
      if (rawFrame.trim()) {
        dispatchFrame(rawFrame);
      }
      splitIdx = buffer.search(/\r?\n\r?\n/);
    }
  }

  if (buffer.trim()) {
    dispatchFrame(buffer);
  }
}
