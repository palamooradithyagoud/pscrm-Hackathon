import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ThinkingOrb } from 'thinking-orbs';
import {
  askAiDoubtStream,
  ChatTurn,
  MentorBlock,
  SimilarPyqItem,
  StudyNoteItem,
} from '../api/aiApi';
import {
  addToDoubtQueue,
  checkPracticeAnswer,
  CheckAnswerResponse,
  FailureTag,
  QuestionItem,
} from '../api/practiceApi';
import { PromptInput } from '../components/ui/AiChatInput';
import { MathText } from '../components/ui/MathText';
import { MentorBlocksView } from '../components/ui/MentorBlocksView';
import { PyqSolverCard } from '../components/ui/PyqSolverCard';
import { formatChapterTitle } from '../utils/chapterDisplay';
import { playCorrectSound, playWrongSound, primeAudioFeedback } from '../utils/soundFeedback';
import '../styles/jeeMainPractice.css';

interface AiMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  lines?: string[];
  mentorBlocks?: MentorBlock[];
  streaming?: boolean;
  attachmentNames?: string[];
  relatedPyqs?: SimilarPyqItem[];
  relatedNotes?: StudyNoteItem[];
}

export interface AiDoubtPageProps {
  onBack: () => void;
  onSelectPyq?: (pyq: SimilarPyqItem) => void;
  onOpenPyqBank?: () => void;
}

const MODEL_MAP: Record<string, string> = {
  'GPT-OSS 120B': 'openai/gpt-oss-120b',
  'Qwen 3.8 27B': 'qwen/qwen3.8-27b',
  'GPT-OSS 20B': 'openai/gpt-oss-20b',
};

const EFFORT_MAP: Record<string, 'low' | 'medium' | 'high'> = {
  Low: 'low',
  Medium: 'medium',
  'Max Effort': 'high',
};

type StreamSegment =
  | { kind: 'line'; text: string; key: string }
  | { kind: 'gap'; key: string }
  | { kind: 'table'; headers: string[]; rows: string[][]; key: string };

const TABLE_SEP_RE = /^\|?[\s:|-]+\|[\s:|-]*$/;

function parseTableCells(rawLine: string): string[] {
  return rawLine
    .trim()
    .replace(/^\|+|\|+$/g, '')
    .split('|')
    .map((cell) => cell.trim());
}

function groupLinesIntoSegments(lines: string[]): StreamSegment[] {
  const segments: StreamSegment[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (trimmed.startsWith('|') && trimmed.slice(1).includes('|')) {
      const tableKey = `tbl-${i}`;
      const blockLines: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur.startsWith('|') && cur.includes('|')) {
          blockLines.push(cur);
          i++;
        } else {
          break;
        }
      }

      const dataRows: string[][] = [];
      for (const ln of blockLines) {
        if (TABLE_SEP_RE.test(ln)) continue;
        const cells = parseTableCells(ln);
        if (cells.length > 0) dataRows.push(cells);
      }

      if (dataRows.length > 0) {
        segments.push({
          kind: 'table',
          headers: dataRows[0],
          rows: dataRows.slice(1),
          key: tableKey,
        });
      }
      continue;
    }

    if (trimmed === '') {
      segments.push({ kind: 'gap', key: `gap-${i}` });
    } else {
      segments.push({ kind: 'line', text: raw, key: `ln-${i}` });
    }
    i++;
  }

  return segments;
}

export const AiDoubtPage: React.FC<AiDoubtPageProps> = ({
  onBack,
  onSelectPyq,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessageItem[]>([]);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);

  const [activePyq, setActivePyq] = useState<SimilarPyqItem | null>(null);
  const [selectedMcq, setSelectedMcq] = useState<Record<string, string>>({});
  const [numInputs, setNumInputs] = useState<Record<string, string>>({});
  const [selectedTags, setSelectedTags] = useState<Record<string, FailureTag>>({});
  const [checkResults, setCheckResults] = useState<Record<string, CheckAnswerResponse>>({});
  const [doubtIds, setDoubtIds] = useState<Set<string>>(new Set());

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const userScrolledUpRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback((smooth = false) => {
    if (userScrolledUpRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      if (smooth) {
        bottomAnchorRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
      } else {
        el.scrollTop = el.scrollHeight;
      }
    });
  }, []);

  const handleBodyScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distFromBottom > 80;
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handlePromptSubmit = async (
    rawText: string,
    meta: { model: string; effort: string; attachments: File[] },
  ) => {
    const clean = rawText.trim();
    if (!clean) {
      if (meta.attachments.length > 0) {
        setError('Please add a brief question or keyword with your image so Rankiee can search.');
      }
      return;
    }
    if (loading) return;

    const userMsg: AiMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      attachmentNames: meta.attachments.map((f) => f.name),
    };

    const botId = `a-${Date.now() + 1}`;
    const placeholderBotMsg: AiMessageItem = {
      id: botId,
      role: 'assistant',
      content: '',
      lines: [],
      mentorBlocks: [],
      streaming: true,
    };

    const historyTurns: ChatTurn[] = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    userScrolledUpRef.current = false;
    setMessages((prev) => [...prev, userMsg, placeholderBotMsg]);
    setLoading(true);
    setError(null);
    window.setTimeout(() => scrollToBottom(true), 20);

    const controller = new AbortController();
    abortRef.current = controller;

    let pendingSources: { relatedPyqs: SimilarPyqItem[]; relatedNotes: StudyNoteItem[] } = {
      relatedPyqs: [],
      relatedNotes: [],
    };
    const queuedLines: string[] = [];
    let streamDone = false;
    let dripTimer: number | null = null;
    let resolveDrained: (() => void) | null = null;

    const finalizeMessage = () => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                streaming: false,
                relatedPyqs: pendingSources.relatedPyqs,
                relatedNotes: pendingSources.relatedNotes,
              }
            : m,
        ),
      );
      window.setTimeout(() => scrollToBottom(true), 30);
    };

    const stepDrip = () => {
      dripTimer = null;
      if (controller.signal.aborted) {
        resolveDrained?.();
        return;
      }
      if (queuedLines.length > 0) {
        const nextLine = queuedLines.shift()!;
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== botId) return m;
            const nextLines = [...(m.lines || []), nextLine];
            return {
              ...m,
              lines: nextLines,
              content: nextLines.join('\n'),
            };
          }),
        );
        scrollToBottom(false);
        dripTimer = window.setTimeout(stepDrip, 55);
        return;
      }
      if (streamDone) {
        resolveDrained?.();
      }
    };

    const enqueueLine = (line: string) => {
      queuedLines.push(line);
      if (dripTimer === null) {
        dripTimer = window.setTimeout(stepDrip, 40);
      }
    };

    try {
      const resolvedModel = MODEL_MAP[meta.model] || 'openai/gpt-oss-120b';
      const resolvedEffort = EFFORT_MAP[meta.effort] || 'low';

      await askAiDoubtStream(
        clean,
        historyTurns,
        4,
        resolvedModel,
        resolvedEffort,
        {
          onSources: (sources) => {
            pendingSources = sources;
          },
          onLine: (line) => {
            enqueueLine(line);
          },
          onMentorBlock: (block) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botId
                  ? {
                      ...m,
                      mentorBlocks: [...(m.mentorBlocks || []), block],
                    }
                  : m,
              ),
            );
            scrollToBottom(false);
          },
          onDone: (_modelUsed, answerMarkdown) => {
            if (answerMarkdown) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === botId
                    ? {
                        ...m,
                        content: answerMarkdown,
                      }
                    : m,
                ),
              );
            }
            streamDone = true;
            if (queuedLines.length === 0 && dripTimer === null) {
              resolveDrained?.();
            }
          },
        },
        controller.signal,
      );

      streamDone = true;
      if (queuedLines.length > 0 || dripTimer !== null) {
        await new Promise<void>((resolve) => {
          resolveDrained = resolve;
          if (dripTimer === null) {
            dripTimer = window.setTimeout(stepDrip, 30);
          }
        });
      }

      finalizeMessage();
    } catch (err) {
      if (dripTimer !== null) {
        window.clearTimeout(dripTimer);
      }
      if (!controller.signal.aborted) {
        setMessages((prev) =>
          prev.filter(
            (m) =>
              !(
                m.id === botId &&
                (m.lines?.length ?? 0) === 0 &&
                (m.mentorBlocks?.length ?? 0) === 0
              ),
          ),
        );
        setError(err instanceof Error ? err.message : 'Unable to reach Rankiee right now.');
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleLocalSubmit = async (q: QuestionItem) => {
    primeAudioFeedback();
    const answer =
      q.question_type === 'MCQ' ? selectedMcq[q.id] : (numInputs[q.id] || '').trim();
    if (!answer) return;
    const res = await checkPracticeAnswer(q.id, answer);
    if (res.is_correct) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    setCheckResults((prev) => ({ ...prev, [q.id]: res }));
  };

  const handleLocalAddDoubt = async (qId: string) => {
    const tag = selectedTags[qId] || 'Concept Gap';
    await addToDoubtQueue(qId, tag);
    setDoubtIds((prev) => new Set(prev).add(qId));
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="ai-page">
      <header className="ai-page-header">
        <div className="ai-page-header-inner">
          <div className="ai-page-top-row">
            <button
              type="button"
              className="ai-page-back"
              onClick={onBack}
              aria-label="Back"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M19 12H5M11 6L5 12L11 18"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <h1 className="ai-page-brand-title">Rankiee</h1>
          </div>
        </div>
      </header>

      {!hasMessages ? (
        <main className="ai-page-empty-center">
          <PromptInput
            onSubmit={(val, meta) => void handlePromptSubmit(val, meta)}
            placeholder="Ask anything..."
            disabled={loading}
            onVoiceError={(msg) => setError(msg)}
          />
          {error && <div className="ai-error-banner">{error}</div>}
        </main>
      ) : (
        <>
          <main ref={scrollRef} onScroll={handleBodyScroll} className="ai-page-body">
            <div className="ai-page-body-inner">
              <div className="ai-chat-list">
                {messages.map((msg) => {
                  const hasMentorBlocks = (msg.mentorBlocks?.length ?? 0) > 0;
                  const hasLines = (msg.lines?.length ?? 0) > 0;
                  const isInitialThinking =
                    msg.role === 'assistant' && msg.streaming && !hasLines && !hasMentorBlocks;
                  const isMidStream =
                    msg.role === 'assistant' && msg.streaming && (hasLines || hasMentorBlocks);

                  return (
                    <div
                      key={msg.id}
                      className={`ai-msg ${msg.role === 'user' ? 'ai-msg--user' : 'ai-msg--bot'}`}
                    >
                      {msg.attachmentNames && msg.attachmentNames.length > 0 && (
                        <div className="ai-related-meta" style={{ marginBottom: 4 }}>
                          <span>Attached: {msg.attachmentNames.join(', ')}</span>
                        </div>
                      )}

                      {msg.role === 'user' ? (
                        <MathText text={msg.content} className="ai-msg-text" />
                      ) : isInitialThinking ? (
                        <div className="rk-thinking-row" aria-live="polite">
                          <span className="rk-thinking-orb-slot">
                            <ThinkingOrb state="composing" size={64} theme="light" />
                          </span>
                          <span className="rk-thinking-label">Thinking…</span>
                        </div>
                      ) : hasMentorBlocks ? (
                        <>
                          <MentorBlocksView blocks={msg.mentorBlocks!} />
                          {isMidStream && (
                            <div className="rk-streaming-orb-tail" aria-hidden="true">
                              <ThinkingOrb state="composing" size={20} theme="light" />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="ai-stream-lines">
                          {groupLinesIntoSegments(
                            msg.lines && msg.lines.length > 0
                              ? msg.lines
                              : msg.content.split('\n'),
                          ).map((seg) => {
                            if (seg.kind === 'gap') {
                              return <div key={seg.key} className="ai-line-gap" />;
                            }
                            if (seg.kind === 'table') {
                              return (
                                <div key={seg.key} className="ai-table-wrap">
                                  <table className="ai-table">
                                    <thead>
                                      <tr>
                                        {seg.headers.map((head, hIdx) => (
                                          <th key={hIdx}>{head}</th>
                                        ))}
                                      </tr>
                                    </thead>
                                    {seg.rows.length > 0 && (
                                      <tbody>
                                        {seg.rows.map((cells, rIdx) => (
                                          <tr key={rIdx}>
                                            {seg.headers.map((_, cIdx) => (
                                              <td key={cIdx}>
                                                <MathText text={cells[cIdx] ?? ''} />
                                              </td>
                                            ))}
                                          </tr>
                                        ))}
                                      </tbody>
                                    )}
                                  </table>
                                </div>
                              );
                            }
                            return (
                              <MathText key={seg.key} text={seg.text} className="ai-line-item" />
                            );
                          })}

                          {isMidStream && (
                            <div className="rk-streaming-orb-tail" aria-hidden="true">
                              <ThinkingOrb state="composing" size={20} theme="light" />
                            </div>
                          )}
                        </div>
                      )}

                      {!msg.streaming && msg.relatedPyqs && msg.relatedPyqs.length > 0 && (
                        <div className="ai-related-wrap">
                          <div className="ai-related-label">Matched JEE Main PYQs</div>
                          <div className="ai-related-list">
                            {msg.relatedPyqs.map((pyq) => (
                              <button
                                key={pyq.id}
                                type="button"
                                className="ai-related-item"
                                onClick={() => {
                                  if (onSelectPyq) {
                                    onSelectPyq(pyq);
                                  } else {
                                    setActivePyq(pyq);
                                  }
                                }}
                              >
                                <div className="ai-related-meta">
                                  <span>
                                    {pyq.subject} • {formatChapterTitle(pyq.chapter)}
                                  </span>
                                  <span>{pyq.year ?? 'PYQ'}</span>
                                </div>
                                <MathText text={pyq.content_latex} className="ai-related-snippet" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {!msg.streaming && msg.relatedNotes && msg.relatedNotes.length > 0 && (
                        <div className="ai-related-wrap">
                          <div className="ai-related-label">Narayana MLM Study References</div>
                          <div className="ai-related-list">
                            {msg.relatedNotes.map((note) => {
                              const noteKey = `${msg.id}-${note.id}`;
                              const isExpanded = expandedNoteId === noteKey;
                              const pageLabel =
                                note.page_start === note.page_end
                                  ? `p. ${note.page_start}`
                                  : `pp. ${note.page_start}-${note.page_end}`;
                              return (
                                <button
                                  key={note.id}
                                  type="button"
                                  className="ai-related-item"
                                  onClick={() => setExpandedNoteId(isExpanded ? null : noteKey)}
                                >
                                  <div className="ai-related-meta">
                                    <span>
                                      {note.subject} • {note.file_name || note.booklet}
                                    </span>
                                    <span>{pageLabel}</span>
                                  </div>
                                  <div
                                    className={isExpanded ? 'ai-note-full' : 'ai-related-snippet'}
                                  >
                                    {note.content}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {error && <div className="ai-error-banner">{error}</div>}
              <div ref={bottomAnchorRef} style={{ height: 4 }} />
            </div>
          </main>

          <footer className="ai-page-footer ai-page-footer--active">
            <div className="ai-page-footer-inner">
              <PromptInput
                onSubmit={(val, meta) => void handlePromptSubmit(val, meta)}
                placeholder="Ask anything..."
                disabled={loading}
                onVoiceError={(msg) => setError(msg)}
              />
            </div>
          </footer>
        </>
      )}

      {activePyq && (
        <div
          className="jm-sol-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Practice Selected PYQ"
          onClick={() => setActivePyq(null)}
        >
          <div className="jm-sol-similar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="jm-sol-modal-head">
              <div>
                <div className="jm-sol-modal-title">JEE Main PYQ</div>
                <div className="jm-sol-modal-sub">
                  {activePyq.subject} • {formatChapterTitle(activePyq.chapter)}
                </div>
              </div>
              <button
                type="button"
                className="jm-hub-back-circle"
                onClick={() => setActivePyq(null)}
                aria-label="Close question modal"
              >
                ✕
              </button>
            </div>

            <PyqSolverCard
              question={activePyq}
              displayIndex={1}
              attempt={undefined}
              checkResult={checkResults[activePyq.id]}
              inDoubt={doubtIds.has(activePyq.id)}
              selectedMcqValue={selectedMcq[activePyq.id]}
              numInputValue={numInputs[activePyq.id] || ''}
              selectedTag={selectedTags[activePyq.id] || 'Concept Gap'}
              onSelectMcq={(qId, opt) =>
                setSelectedMcq((prev) => ({ ...prev, [qId]: opt }))
              }
              onChangeNumInput={(qId, val) =>
                setNumInputs((prev) => ({ ...prev, [qId]: val }))
              }
              onSelectTag={(qId, tag) =>
                setSelectedTags((prev) => ({ ...prev, [qId]: tag }))
              }
              onSubmit={handleLocalSubmit}
              onAddDoubt={handleLocalAddDoubt}
            />
          </div>
        </div>
      )}
    </div>
  );
};
