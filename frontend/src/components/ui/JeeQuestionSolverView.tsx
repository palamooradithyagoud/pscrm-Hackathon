import React, { useEffect, useState } from 'react';
import {
  explainQuestion,
  getSimilarPyqs,
  SimilarPyqItem,
} from '../../api/aiApi';
import {
  CheckAnswerResponse,
  FailureTag,
  QuestionItem,
} from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { PracticeAttemptRecord } from './JeeMainHubOverview';
import { MathText } from './MathText';
import { PyqSolverCard } from './PyqSolverCard';

function toYouTubeEmbedUrl(urlOrId: string): string | null {
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;

  const embedMatch = trimmed.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch?.[1]) {
    return `https://www.youtube.com/embed/${embedMatch[1]}?rel=0`;
  }

  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch?.[1]) {
    return `https://www.youtube.com/embed/${watchMatch[1]}?rel=0`;
  }

  const shortMatch = trimmed.match(/(?:youtu\.be\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{6,})/);
  if (shortMatch?.[1]) {
    return `https://www.youtube.com/embed/${shortMatch[1]}?rel=0`;
  }

  if (!/^https?:\/\//i.test(trimmed) && /^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return `https://www.youtube.com/embed/${trimmed}?rel=0`;
  }
  return null;
}

const FAILURE_TAGS: FailureTag[] = [
  'Concept Gap',
  'Formula Forgot',
  'Calculation / Silly Mistake',
  'Time Trap',
];

interface JeeQuestionSolverViewProps {
  chapterTitle: string;
  question: QuestionItem;
  questionNumber: number;
  totalQuestions: number;
  hasPrev: boolean;
  hasNext: boolean;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  attempt: PracticeAttemptRecord | undefined;
  checkResult: CheckAnswerResponse | undefined;
  inDoubt: boolean;
  selectedMcqValue: string | undefined;
  numInputValue: string;
  selectedTag: FailureTag;
  onSelectMcq: (questionId: string, optionKey: string) => void;
  onChangeNumInput: (questionId: string, value: string) => void;
  onSelectTag: (questionId: string, tag: FailureTag) => void;
  onCheckAnswer: (question: QuestionItem) => void;
  onRetry: (questionId: string) => void;
  onAddDoubt: (questionId: string) => void;
  allAttempts?: Record<string, PracticeAttemptRecord>;
  allCheckResults?: Record<string, CheckAnswerResponse>;
  doubtIds?: Set<string>;
  allSelectedMcq?: Record<string, string>;
  allNumInputs?: Record<string, string>;
  allSelectedTags?: Record<string, FailureTag>;
}

function formatQuestionTimer(seconds: number): string {
  if (seconds < 60) {
    return `${String(seconds).padStart(2, '0')}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const JeeQuestionSolverView: React.FC<JeeQuestionSolverViewProps> = ({
  chapterTitle,
  question: q,
  questionNumber,
  totalQuestions,
  hasPrev,
  hasNext,
  onBack,
  onPrev,
  onNext,
  attempt: att,
  checkResult: res,
  inDoubt,
  selectedMcqValue,
  numInputValue,
  selectedTag,
  onSelectMcq,
  onChangeNumInput,
  onSelectTag,
  onCheckAnswer,
  onRetry,
  onAddDoubt,
  allAttempts = {},
  allCheckResults = {},
  doubtIds = new Set<string>(),
  allSelectedMcq = {},
  allNumInputs = {},
  allSelectedTags = {},
}) => {
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [videoPromptDismissed, setVideoPromptDismissed] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [aiHint, setAiHint] = useState<string | null>(null);
  const [aiHintLoading, setAiHintLoading] = useState(false);
  const [aiSolution, setAiSolution] = useState<string | null>(null);
  const [aiSolutionLoading, setAiSolutionLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [similarPyqs, setSimilarPyqs] = useState<SimilarPyqItem[] | null>(null);
  const [similarLoading, setSimilarLoading] = useState(false);
  const [activeSimilarPyq, setActiveSimilarPyq] = useState<SimilarPyqItem | null>(null);

  useEffect(() => {
    setSecondsElapsed(0);
    setTagMenuOpen(false);
    setRevealAnswer(false);
    setVideoPromptDismissed(false);
    setVideoModalOpen(false);
    setAiHint(null);
    setAiSolution(null);
    setAiError(null);
    setSimilarPyqs(null);
    setActiveSimilarPyq(null);
    const timer = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [q.id]);

  const handleLoadAiHint = async () => {
    if (aiHintLoading) return;
    if (aiHint) {
      setAiHint(null);
      return;
    }
    setAiHintLoading(true);
    setAiError(null);
    try {
      const wrongGuess = q.question_type === 'MCQ' ? selectedMcqValue : numInputValue;
      const out = await explainQuestion(q.id, 'hint', wrongGuess);
      setAiHint(out.content_markdown);
      if (out.related_pyqs.length > 0 && !similarPyqs) {
        setSimilarPyqs(out.related_pyqs);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI hint.');
    } finally {
      setAiHintLoading(false);
    }
  };

  const handleLoadAiSolution = async () => {
    if (aiSolutionLoading) return;
    setAiSolutionLoading(true);
    setAiError(null);
    try {
      const out = await explainQuestion(q.id, 'solution');
      setAiSolution(out.content_markdown);
      if (out.related_pyqs.length > 0 && !similarPyqs) {
        setSimilarPyqs(out.related_pyqs);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI solution.');
    } finally {
      setAiSolutionLoading(false);
    }
  };

  const handleLoadSimilarPyqs = async () => {
    if (similarLoading) return;
    if (similarPyqs !== null) {
      setSimilarPyqs(null);
      return;
    }
    setSimilarLoading(true);
    setAiError(null);
    try {
      const out = await getSimilarPyqs(q.id, 3);
      setSimilarPyqs(out.items);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch similar PYQs.');
    } finally {
      setSimilarLoading(false);
    }
  };

  useEffect(() => {
    if (!res) {
      setRevealAnswer(false);
      setVideoPromptDismissed(false);
      setVideoModalOpen(false);
    }
  }, [res]);

  const opts =
    q.question_type === 'MCQ'
      ? q.options_json && Object.keys(q.options_json).length > 0
        ? Object.entries(q.options_json)
        : [
          ['A', 'Option A (see image)'],
          ['B', 'Option B (see image)'],
          ['C', 'Option C (see image)'],
          ['D', 'Option D (see image)'],
        ]
      : [];

  const canCheck =
    q.question_type === 'MCQ' ? Boolean(selectedMcqValue) : numInputValue.trim().length > 0;

  return (
    <div className="jm-sol-shell">
      {/* Top Single-Row Bar */}
      <header className="jm-sol-header">
        <div className="jm-sol-header-inner">
          <button
            type="button"
            className="jm-sol-icon-btn"
            onClick={onBack}
            aria-label="Back to all questions"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M19 12H5M11 6L5 12L11 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="jm-sol-breadcrumb" title={`JEE Main > ${chapterTitle}`}>
            JEE Main &gt; {chapterTitle}
          </div>

          <div className="jm-sol-gear-wrap">
            <button
              type="button"
              className="jm-sol-icon-btn"
              onClick={() => setTagMenuOpen((prev) => !prev)}
              aria-label="Choose doubt tag"
              aria-expanded={tagMenuOpen}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M19.4 15A1.65 1.65 0 0 0 19.73 16.82L19.79 16.88A2 2 0 1 1 16.96 19.71L16.9 19.65A1.65 1.65 0 0 0 15.08 19.32A1.65 1.65 0 0 0 14 20.84V21A2 2 0 1 1 10 21V20.91A1.65 1.65 0 0 0 8.92 19.4A1.65 1.65 0 0 0 7.1 19.73L7.04 19.79A2 2 0 1 1 4.21 16.96L4.27 16.9A1.65 1.65 0 0 0 4.6 15.08A1.65 1.65 0 0 0 3.08 14H3A2 2 0 1 1 3 10H3.09A1.65 1.65 0 0 0 4.6 8.92A1.65 1.65 0 0 0 4.27 7.1L4.21 7.04A2 2 0 1 1 7.04 4.21L7.1 4.27A1.65 1.65 0 0 0 8.92 4.6H9A1.65 1.65 0 0 0 10 3.08V3A2 2 0 1 1 14 3V3.09A1.65 1.65 0 0 0 15 4.6A1.65 1.65 0 0 0 16.82 4.27L16.88 4.21A2 2 0 1 1 19.71 7.04L19.65 7.1A1.65 1.65 0 0 0 19.32 8.92V9A1.65 1.65 0 0 0 20.84 10H21A2 2 0 1 1 21 14H20.91A1.65 1.65 0 0 0 19.4 15Z"
                  stroke="currentColor"
                  strokeWidth="1.65"
                />
              </svg>
            </button>

            {tagMenuOpen && (
              <div className="jm-sol-tag-popover" role="menu" aria-label="Doubt Failure Tag">
                <div className="jm-yd-menu-title">Doubt Tag</div>
                {FAILURE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`jm-yd-option ${selectedTag === tag ? 'jm-yd-option--selected' : ''}`}
                    onClick={() => {
                      onSelectTag(q.id, tag);
                      setTagMenuOpen(false);
                    }}
                  >
                    <span
                      className={`jm-yd-radio ${selectedTag === tag ? 'jm-yd-radio--checked' : ''}`}
                      aria-hidden="true"
                    >
                      {selectedTag === tag && <span className="jm-yd-radio-dot" />}
                    </span>
                    <span className="jm-yd-option-label">{tag}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main White Content Canvas */}
      <main className="jm-sol-main">
        {/* Q Index + Live Stopwatch Pill + Bookmark Circle */}
        <div className="jm-sol-meta-row">
          <div className="jm-sol-qcount">
            <span>
              Q {questionNumber} / {totalQuestions}
            </span>
            <span className="jm-sol-type-dot" aria-hidden="true">
              •
            </span>
            <span className="jm-sol-type-lbl">{q.question_type}</span>
          </div>

          <div className="jm-sol-timer-pill" aria-label={`Elapsed time ${formatQuestionTimer(secondsElapsed)}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
              <path d="M12 7.5V12L15 14" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            <span>{formatQuestionTimer(secondsElapsed)}</span>
          </div>

          <div className="jm-sol-meta-actions">
            <button
              type="button"
              className={`jm-sol-circle-btn ${inDoubt ? 'jm-sol-circle-btn--saved' : ''}`}
              onClick={() => onAddDoubt(q.id)}
              title={inDoubt ? `Saved in Doubt Queue (${selectedTag})` : `Save to Doubt Queue (${selectedTag})`}
              aria-label={inDoubt ? 'Saved in Doubt Queue' : 'Save to Doubt Queue'}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill={inDoubt ? 'currentColor' : 'none'} aria-hidden="true">
                <path
                  d="M6.5 4.5H17.5V20L12 16.2L6.5 20V4.5Z"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Exam Year & Shift Subtitle */}
        <div className="jm-sol-shift">
          JEE Main {q.year ?? ''}
          {q.shift ? ` (${q.shift})` : ''}
        </div>

        {/* Question Body */}
        <div className="jm-sol-body">
          <MathText text={q.content_latex} className="jm-sol-question-text" />
          {q.image_url && (
            <img src={q.image_url} alt="Question diagram" className="jm-sol-diagram" />
          )}
        </div>

        {/* Show Correct Answer & AI Hint Toggle Row (when answer is wrong) */}
        {res && !res.is_correct && (
          <div className="jm-sol-wrong-actions">
            <button
              type="button"
              className="jm-sol-show-ans-bar"
              onClick={() => setRevealAnswer((prev) => !prev)}
            >
              {revealAnswer ? 'Hide correct answer' : 'Show correct answer'}
            </button>
            <button
              type="button"
              className="jm-sol-ai-hint-bar"
              onClick={() => void handleLoadAiHint()}
              disabled={aiHintLoading}
            >
              {aiHintLoading ? 'Thinking…' : aiHint ? 'Hide AI Hint' : 'AI Hint'}
            </button>
          </div>
        )}

        {aiHint && (
          <div className="jm-sol-ai-card">
            <div className="jm-sol-ai-label">AI Concept Hint (Groq)</div>
            <MathText text={aiHint} className="jm-sol-ai-body" />
          </div>
        )}

        {aiError && <div className="jm-sol-ai-error">{aiError}</div>}

        {/* Vertical Stacked Options (or Numerical Input) */}
        {q.question_type === 'MCQ' ? (
          <div className="jm-sol-options">
            {opts.map(([key, val]) => {
              const isSelected = selectedMcqValue === key;
              const isWrongChosen = Boolean(res && isSelected && !res.is_correct);
              const isCorrectOption = Boolean(
                res && (res.is_correct || revealAnswer) && res.correct_answer === key,
              );

              const optStateClass = isCorrectOption
                ? 'jm-sol-opt--correct'
                : isWrongChosen
                  ? 'jm-sol-opt--wrong'
                  : isSelected
                    ? 'jm-sol-opt--selected'
                    : '';

              return (
                <button
                  key={key}
                  type="button"
                  className={`jm-sol-opt ${optStateClass}`}
                  disabled={Boolean(res?.is_correct)}
                  onClick={() => onSelectMcq(q.id, key)}
                >
                  {isWrongChosen && (
                    <span className="jm-sol-opt-status jm-sol-opt-status--wrong">
                      <span>Your answer</span>
                      <span className="jm-sol-status-dot">✕</span>
                    </span>
                  )}
                  {isCorrectOption && (
                    <span className="jm-sol-opt-status jm-sol-opt-status--correct">
                      <span>{isSelected ? 'Your answer' : 'Correct answer'}</span>
                      <span className="jm-sol-status-dot">✓</span>
                    </span>
                  )}
                  <span className="jm-sol-opt-circle">{key}</span>
                  <div className="jm-sol-opt-content">
                    <MathText text={val} />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="jm-sol-num-box">
            <label htmlFor="sol-num-input" className="jm-sol-num-label">
              Enter Numerical Answer
            </label>
            <div className="jm-sol-num-input-wrap">
              {res && !res.is_correct && (
                <span className="jm-sol-opt-status jm-sol-opt-status--wrong">
                  <span>Your answer</span>
                  <span className="jm-sol-status-dot">✕</span>
                </span>
              )}
              {res && res.is_correct && (
                <span className="jm-sol-opt-status jm-sol-opt-status--correct">
                  <span>Correct</span>
                  <span className="jm-sol-status-dot">✓</span>
                </span>
              )}
              <input
                id="sol-num-input"
                type="text"
                className={`jm-sol-num-input ${
                  res
                    ? res.is_correct
                      ? 'jm-sol-num-input--correct'
                      : 'jm-sol-num-input--wrong'
                    : ''
                }`}
                placeholder="Type your numerical value..."
                disabled={Boolean(res?.is_correct)}
                value={numInputValue}
                onChange={(e) => onChangeNumInput(q.id, e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Answer Verification & Solution Box (only when Correct or Show Correct Answer toggled) */}
        {res && (res.is_correct || revealAnswer) && (
          <div
            className={`jm-sol-result ${res.is_correct ? 'jm-sol-result--correct' : 'jm-sol-result--info'}`}
          >
            <div className="jm-sol-result-head">
              <strong>
                {res.is_correct
                  ? `Correct! — Answer: ${res.correct_answer} (+${res.marks_awarded} marks)`
                  : `Correct Answer: ${res.correct_answer}`}
              </strong>
              {!aiSolution && (
                <button
                  type="button"
                  className="jm-sol-ai-sol-btn"
                  onClick={() => void handleLoadAiSolution()}
                  disabled={aiSolutionLoading}
                >
                  {aiSolutionLoading ? 'Solving…' : 'AI Step-by-Step'}
                </button>
              )}
            </div>
            {res.solution_latex && (
              <MathText text={res.solution_latex} className="jm-solution" />
            )}
            {aiSolution && (
              <div className="jm-sol-ai-sol-wrap">
                <div className="jm-sol-ai-label">AI Step-by-Step Solution (Groq)</div>
                <MathText text={aiSolution} className="jm-sol-ai-body" />
              </div>
            )}
          </div>
        )}

        {!res && att && (
          <div className="jm-sol-prev-attempt">
            Previously attempted ({att.selected_answer}) —{' '}
            <strong>{att.is_correct ? 'Correct' : 'Incorrect'}</strong>
          </div>
        )}

        {/* Similar PYQs via Upstash Vector */}
        <div className="jm-sol-similar-section">
          <button
            type="button"
            className="jm-sol-similar-trigger"
            onClick={() => void handleLoadSimilarPyqs()}
            disabled={similarLoading}
          >
            <span>
              {similarLoading
                ? 'Finding Similar PYQs…'
                : similarPyqs
                  ? 'Hide Similar PYQs'
                  : 'Find Similar PYQs (Vector Search)'}
            </span>
            <span aria-hidden="true">{similarPyqs ? '▴' : '▾'}</span>
          </button>

          {similarPyqs && (
            <div className="jm-sol-similar-list">
              {similarPyqs.length === 0 ? (
                <p className="jm-hub-muted-copy">No similar PYQs found for this question.</p>
              ) : (
                similarPyqs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="ai-related-item"
                    onClick={() => setActiveSimilarPyq(item)}
                  >
                    <div className="ai-related-meta">
                      <span>
                        {item.subject} • {formatChapterTitle(item.chapter)}
                      </span>
                      <span>
                        {item.year ?? 'PYQ'} · {Math.round(item.score * 100)}% match
                      </span>
                    </div>
                    <MathText text={item.content_latex} className="ai-related-snippet" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </main>

      {/* Sticky Bottom Stack: Video Solution Popup + 3-Button Footer */}
      <div className="jm-sol-bottom-dock">
        {res && !res.is_correct && !videoPromptDismissed && (
          <div className="jm-sol-video-prompt-wrap">
            <div className="jm-sol-video-prompt" role="region" aria-label="Video solution prompt">
              <button
                type="button"
                className="jm-sol-vp-main"
                onClick={() => setVideoModalOpen(true)}
              >
                <span className="jm-sol-vp-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="6" width="13" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                    <path d="M16 10L21 7.5V16.5L16 14V10Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="jm-sol-vp-copy">
                  <span className="jm-sol-vp-title">View Video Solution</span>
                  <span className="jm-sol-vp-sub">Watch step-by-step concept explanation</span>
                </span>
                <span className="jm-sol-vp-watch">Watch</span>
              </button>
              <button
                type="button"
                className="jm-sol-vp-close"
                onClick={() => setVideoPromptDismissed(true)}
                aria-label="Dismiss video solution popup"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        <footer className="jm-sol-footer">
          <div className="jm-sol-footer-inner">
            <button
              type="button"
              className="jm-sol-foot-btn jm-sol-foot-btn--nav"
              disabled={!hasPrev}
              onClick={onPrev}
            >
              Previous
            </button>

            {res && !res.is_correct ? (
              <button
                type="button"
                className="jm-sol-foot-btn jm-sol-foot-btn--retry"
                onClick={() => {
                  setRevealAnswer(false);
                  setVideoPromptDismissed(false);
                  onRetry(q.id);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M4 12A8 8 0 1 0 6.3 6.3L4 8.5M4 4V8.5H8.5"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Try Again</span>
              </button>
            ) : (
              <button
                type="button"
                className={`jm-sol-foot-btn jm-sol-foot-btn--check ${canCheck && !res?.is_correct ? 'jm-sol-foot-btn--ready' : ''}`}
                disabled={!canCheck || Boolean(res?.is_correct)}
                onClick={() => onCheckAnswer(q)}
              >
                {res?.is_correct ? 'Checked ✓' : 'Check Answer'}
              </button>
            )}

            <button
              type="button"
              className="jm-sol-foot-btn jm-sol-foot-btn--nav"
              disabled={!hasNext}
              onClick={onNext}
            >
              Next
            </button>
          </div>
        </footer>
      </div>

      {/* Video Solution Modal Overlay */}
      {videoModalOpen && (
        <div
          className="jm-sol-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Video Solution"
          onClick={() => setVideoModalOpen(false)}
        >
          <div className="jm-sol-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="jm-sol-modal-head">
              <div>
                <div className="jm-sol-modal-title">Video Solution</div>
                <div className="jm-sol-modal-sub">
                  {chapterTitle} • Q {questionNumber}
                </div>
              </div>
              <button
                type="button"
                className="jm-hub-back-circle"
                onClick={() => setVideoModalOpen(false)}
                aria-label="Close video solution"
              >
                ✕
              </button>
            </div>

            {res?.video_solution_url ? (
              (() => {
                const ytEmbedUrl = toYouTubeEmbedUrl(res.video_solution_url);
                if (ytEmbedUrl) {
                  return (
                    <div className="jm-sol-video-frame">
                      <iframe
                        src={ytEmbedUrl}
                        title={`${chapterTitle} Q${questionNumber} Video Solution`}
                        className="jm-sol-yt-iframe"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  );
                }
                return (
                  <div className="jm-sol-video-frame">
                    <video
                      src={res.video_solution_url}
                      controls
                      autoPlay
                      playsInline
                      className="jm-sol-native-video"
                    />
                  </div>
                );
              })()
            ) : (
              <div className="jm-sol-video-empty">
                <p className="jm-sol-video-empty-title">No video solution uploaded yet</p>
                <p className="jm-sol-video-empty-sub">
                  You can review the answer or save this question to your Doubt Queue to revisit later.
                </p>
                <div className="jm-sol-video-empty-actions">
                  <button
                    type="button"
                    className="jm-sol-empty-btn jm-sol-empty-btn--primary"
                    onClick={() => {
                      setRevealAnswer(true);
                      setVideoModalOpen(false);
                    }}
                  >
                    Show Text Solution
                  </button>
                  <button
                    type="button"
                    className="jm-sol-empty-btn"
                    onClick={() => {
                      onAddDoubt(q.id);
                      setVideoModalOpen(false);
                    }}
                  >
                    {inDoubt ? 'In Doubt Queue ✓' : '+ Save to Doubt Queue'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Similar PYQ Interactive Quick-Solve Modal */}
      {activeSimilarPyq && (
        <div
          className="jm-sol-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Similar PYQ Practice"
          onClick={() => setActiveSimilarPyq(null)}
        >
          <div className="jm-sol-similar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="jm-sol-modal-head">
              <div>
                <div className="jm-sol-modal-title">Similar JEE Main PYQ</div>
                <div className="jm-sol-modal-sub">
                  {activeSimilarPyq.subject} • {formatChapterTitle(activeSimilarPyq.chapter)}
                </div>
              </div>
              <button
                type="button"
                className="jm-hub-back-circle"
                onClick={() => setActiveSimilarPyq(null)}
                aria-label="Close similar question"
              >
                ✕
              </button>
            </div>

            <PyqSolverCard
              question={activeSimilarPyq}
              displayIndex={1}
              attempt={allAttempts[activeSimilarPyq.id]}
              checkResult={allCheckResults[activeSimilarPyq.id]}
              inDoubt={doubtIds.has(activeSimilarPyq.id)}
              selectedMcqValue={allSelectedMcq[activeSimilarPyq.id]}
              numInputValue={allNumInputs[activeSimilarPyq.id] || ''}
              selectedTag={allSelectedTags[activeSimilarPyq.id] || 'Concept Gap'}
              onSelectMcq={onSelectMcq}
              onChangeNumInput={onChangeNumInput}
              onSelectTag={onSelectTag}
              onSubmit={onCheckAnswer}
              onAddDoubt={onAddDoubt}
            />
          </div>
        </div>
      )}
    </div>
  );
};
