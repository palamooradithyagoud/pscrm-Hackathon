import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChapterNode,
  CheckAnswerResponse,
  FailureTag,
  QuestionItem,
  TopicOption,
} from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { HubSubjectTarget, PracticeAttemptRecord } from './JeeMainHubOverview';
import { JeeQuestionSolverView } from './JeeQuestionSolverView';
import { MathText } from './MathText';
import { YearScopeDropdown } from './YearScopeDropdown';

interface JeeChapterQuestionsViewProps {
  subject: HubSubjectTarget;
  chapter: string;
  chapterNode: ChapterNode | undefined;
  activeSubTab: 'all' | 'topics';
  onSubTabChange: (tab: 'all' | 'topics') => void;
  onBackToDetail: () => void;
  items: QuestionItem[];
  total: number;
  loading: boolean;
  errorMessage: string | null;
  offset: number;
  pageSize: number;
  onPageChange: (nextOffset: number) => void;
  selectedTopic: string;
  selectedYear: string;
  selectedType: string;
  selectedDifficulty: string;
  attemptStatus: string;
  sortOrder: string;
  availableYears: number[];
  onTopicChange: (topic: string) => void;
  onYearChange: (year: string) => void;
  onTypeChange: (qtype: string) => void;
  onDifficultyChange: (diff: string) => void;
  onAttemptStatusChange: (status: string) => void;
  onSortOrderChange: (order: string) => void;
  attempts: Record<string, PracticeAttemptRecord>;
  doubtIds: Set<string>;
  selectedMcq: Record<string, string>;
  numInputs: Record<string, string>;
  checkResults: Record<string, CheckAnswerResponse>;
  selectedTags: Record<string, FailureTag>;
  onSelectMcq: (questionId: string, optionKey: string) => void;
  onChangeNumInput: (questionId: string, value: string) => void;
  onSelectTag: (questionId: string, tag: FailureTag) => void;
  onSubmitAnswer: (question: QuestionItem) => void;
  onRetryQuestion: (questionId: string) => void;
  onAddDoubt: (questionId: string) => void;
}

export const JeeChapterQuestionsView: React.FC<JeeChapterQuestionsViewProps> = ({
  chapter,
  chapterNode,
  activeSubTab,
  onSubTabChange,
  onBackToDetail,
  items,
  total,
  loading,
  errorMessage,
  offset,
  pageSize,
  onPageChange,
  selectedTopic,
  selectedYear,
  selectedType,
  selectedDifficulty,
  attemptStatus,
  sortOrder,
  availableYears,
  onTopicChange,
  onYearChange,
  onTypeChange,
  onDifficultyChange,
  onAttemptStatusChange,
  onSortOrderChange,
  attempts,
  doubtIds,
  selectedMcq,
  numInputs,
  checkResults,
  selectedTags,
  onSelectMcq,
  onChangeNumInput,
  onSelectTag,
  onSubmitAnswer,
  onRetryQuestion,
  onAddDoubt,
}) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [showFiltersDrawer, setShowFiltersDrawer] = useState(false);
  const [topicFilterMode, setTopicFilterMode] = useState<'all' | 'high' | 'alpha'>('all');
  const pendingPageTargetRef = useRef<'first' | 'last' | null>(null);

  useEffect(() => {
    pendingPageTargetRef.current = null;
    setActiveIdx(null);
  }, [chapter, selectedTopic, selectedYear, selectedType, attemptStatus, sortOrder]);

  useEffect(() => {
    if (!loading && pendingPageTargetRef.current && items.length > 0) {
      const target = pendingPageTargetRef.current;
      pendingPageTargetRef.current = null;
      setActiveIdx(target === 'first' ? 0 : items.length - 1);
    }
  }, [loading, items]);

  const displayTitle = formatChapterTitle(chapter, chapterNode);
  const hideAttempted = attemptStatus === 'unattempted';

  const topicsList: TopicOption[] = useMemo(() => {
    const raw = chapterNode?.topics ?? [];
    if (topicFilterMode === 'high') {
      return raw.filter((t) => t.count >= 10);
    }
    if (topicFilterMode === 'alpha') {
      return [...raw].sort((a, b) => a.topic.localeCompare(b.topic));
    }
    return raw;
  }, [chapterNode, topicFilterMode]);

  const topTopicThreshold = useMemo(() => {
    const counts = (chapterNode?.topics ?? []).map((t) => t.count).sort((a, b) => b - a);
    return counts.length > 1 ? Math.max(10, counts[1]) : 10;
  }, [chapterNode]);

  const sortLabel =
    sortOrder === 'year_asc'
      ? 'Year-wise (Old to New)'
      : sortOrder === 'random'
        ? 'Random Mix'
        : 'Year-wise (New to Old)';

  const cycleSortOrder = () => {
    if (sortOrder === 'year_desc' || sortOrder === 'default') {
      onSortOrderChange('year_asc');
    } else if (sortOrder === 'year_asc') {
      onSortOrderChange('random');
    } else {
      onSortOrderChange('year_desc');
    }
  };

  const handleBackPress = () => {
    if (activeIdx !== null) {
      setActiveIdx(null);
      return;
    }
    onBackToDetail();
  };

  const activeQuestion = activeIdx !== null ? items[activeIdx] : undefined;

  if (activeQuestion && activeIdx !== null) {
    const globalNumber = offset + activeIdx + 1;
    const hasPrev = activeIdx > 0 || offset > 0;
    const hasNext = activeIdx + 1 < items.length || offset + items.length < total;

    return (
      <JeeQuestionSolverView
        chapterTitle={displayTitle}
        question={activeQuestion}
        questionNumber={globalNumber}
        totalQuestions={total}
        hasPrev={hasPrev}
        hasNext={hasNext}
        onBack={() => setActiveIdx(null)}
        onPrev={() => {
          if (activeIdx > 0) {
            setActiveIdx(activeIdx - 1);
          } else if (offset > 0) {
            pendingPageTargetRef.current = 'last';
            onPageChange(Math.max(0, offset - pageSize));
          }
        }}
        onNext={() => {
          if (activeIdx + 1 < items.length) {
            setActiveIdx(activeIdx + 1);
          } else if (offset + items.length < total) {
            pendingPageTargetRef.current = 'first';
            onPageChange(offset + pageSize);
          }
        }}
        attempt={attempts[activeQuestion.id]}
        checkResult={checkResults[activeQuestion.id]}
        inDoubt={doubtIds.has(activeQuestion.id)}
        selectedMcqValue={selectedMcq[activeQuestion.id]}
        numInputValue={numInputs[activeQuestion.id] || ''}
        selectedTag={selectedTags[activeQuestion.id] || 'Concept Gap'}
        onSelectMcq={onSelectMcq}
        onChangeNumInput={onChangeNumInput}
        onSelectTag={onSelectTag}
        onCheckAnswer={onSubmitAnswer}
        onRetry={onRetryQuestion}
        onAddDoubt={onAddDoubt}
        allAttempts={attempts}
        allCheckResults={checkResults}
        doubtIds={doubtIds}
        allSelectedMcq={selectedMcq}
        allNumInputs={numInputs}
        allSelectedTags={selectedTags}
      />
    );
  }

  return (
    <div className="jm-cq-page">
      {/* Sticky Chapter Header with 2-Tab Bar */}
      <header className="jm-hub-header">
        <div className="jm-cq-header-inner">
          <div className="jm-cq-top-row">
            <button
              type="button"
              className="jm-hub-back-circle"
              onClick={handleBackPress}
              aria-label={activeIdx !== null ? 'Back to questions list' : 'Back to chapter overview'}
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
            <h1 className="jm-cq-header-title" title={displayTitle}>
              {displayTitle}
            </h1>
          </div>

          <nav className="jm-cq-tabs" aria-label="Chapter PYQ Modes">
            <button
              type="button"
              className={`jm-cq-tab ${activeSubTab === 'all' ? 'jm-cq-tab--active' : ''}`}
              onClick={() => {
                setActiveIdx(null);
                onSubTabChange('all');
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 12A8 8 0 1 0 6.3 6.3L4 8.5M4 4V8.5H8.5M12 7.5V12L15 14"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>All PYQs</span>
            </button>

            <button
              type="button"
              className={`jm-cq-tab ${activeSubTab === 'topics' ? 'jm-cq-tab--active' : ''}`}
              onClick={() => {
                setActiveIdx(null);
                onSubTabChange('topics');
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 6H20M9 12H20M9 18H20M4.5 6H5M4.5 12H5M4.5 18H5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <span>Topic-Wise PYQs</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="jm-hub-main jm-cq-main">
        {activeSubTab === 'topics' ? (
          /* ================= TOPIC-WISE PYQS TAB ================= */
          <div className="jm-cq-topics-wrap">
            <div className="jm-cq-chips-scroll" role="group" aria-label="Topic filters">
              <button
                type="button"
                className={`jm-cq-chip ${topicFilterMode === 'all' ? 'jm-cq-chip--active' : ''}`}
                onClick={() => setTopicFilterMode('all')}
              >
                All Topics ({chapterNode?.topics.length ?? 0})
              </button>
              <button
                type="button"
                className={`jm-cq-chip ${topicFilterMode === 'high' ? 'jm-cq-chip--active' : ''}`}
                onClick={() => setTopicFilterMode('high')}
              >
                High Weightage
              </button>
              <button
                type="button"
                className={`jm-cq-chip ${topicFilterMode === 'alpha' ? 'jm-cq-chip--active' : ''}`}
                onClick={() => setTopicFilterMode('alpha')}
              >
                A–Z
              </button>
            </div>

            <div className="jm-cq-topic-cards">
              {topicsList.length === 0 ? (
                <div className="jm-hub-card">
                  <p className="jm-hub-muted-copy">No topics match this filter.</p>
                </div>
              ) : (
                topicsList.map((t) => {
                  const isMustDo = t.count >= topTopicThreshold;
                  return (
                    <button
                      key={t.topic}
                      type="button"
                      className="jm-cq-topic-card"
                      onClick={() => {
                        onTopicChange(t.topic);
                        onSubTabChange('all');
                      }}
                    >
                      <div className="jm-cq-topic-copy">
                        <span className="jm-cq-topic-name">{t.topic}</span>
                        <span className="jm-cq-topic-count">{t.count} Questions</span>
                      </div>
                      <div className="jm-cq-topic-right">
                        {isMustDo && <span className="jm-cq-mustdo-badge">MUST DO</span>}
                        <span className="jm-cq-topic-arrow" aria-hidden="true">
                          ›
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          /* ================= ALL PYQS LIST SCREEN ================= */
          <div className="jm-cq-all-wrap">
            <div className="jm-cq-actions-padding">
              {/* 2 Action Cards: Practice Chapter + Take Chapter Test */}
              <div className="jm-cq-mode-grid">
                <button
                  type="button"
                  className="jm-cq-mode-card"
                  disabled={items.length === 0}
                  onClick={() => setActiveIdx(0)}
                >
                  <div className="jm-cq-mode-title">Practice Chapter →</div>
                  <div className="jm-cq-mode-sub">Solve Qs & view solutions</div>
                  <span className="jm-cq-mode-corner jm-cq-mode-corner--green" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <rect x="5" y="4" width="14" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                      <path d="M9 12L11 14L15.5 9.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>

                <button
                  type="button"
                  className="jm-cq-mode-card"
                  disabled={items.length === 0}
                  onClick={() => setActiveIdx(0)}
                >
                  <div className="jm-cq-mode-title">Take Chapter Test →</div>
                  <div className="jm-cq-mode-sub">Attempt as timed sprint</div>
                  <span className="jm-cq-mode-corner jm-cq-mode-corner--rose" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <rect x="4" y="5" width="16" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.9" />
                      <path d="M8 10H16M8 14H13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    </svg>
                  </span>
                </button>
              </div>

              {/* Filter Chips Row */}
              <div className="jm-cq-filter-bar">
                <button
                  type="button"
                  className={`jm-cq-icon-filter-btn ${showFiltersDrawer ? 'jm-cq-icon-filter-btn--active' : ''}`}
                  onClick={() => setShowFiltersDrawer((prev) => !prev)}
                  aria-label="Toggle chapter filters"
                  aria-expanded={showFiltersDrawer}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M4 7H20M7 12H17M10 17H14"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>

                <button
                  type="button"
                  className={`jm-cq-switch-chip ${hideAttempted ? 'jm-cq-switch-chip--on' : ''}`}
                  onClick={() => onAttemptStatusChange(hideAttempted ? 'all' : 'unattempted')}
                  role="switch"
                  aria-checked={hideAttempted}
                >
                  <span>Hide Attempted</span>
                  <span className="jm-cq-switch-track" aria-hidden="true">
                    <span className="jm-cq-switch-thumb" />
                  </span>
                </button>

                <div
                  className={`jm-cq-year-chip-wrap ${selectedYear ? 'jm-cq-year-chip-wrap--active' : ''}`}
                >
                  <YearScopeDropdown
                    value={selectedYear || 'all'}
                    options={[
                      { value: 'all', label: 'Years' },
                      ...availableYears.map((yr) => ({
                        value: String(yr),
                        label: `${yr} PYQ`,
                      })),
                    ]}
                    onChange={(val) => onYearChange(val === 'all' ? '' : val)}
                    ariaLabel="Filter chapter questions by year"
                  />
                </div>

                <button
                  type="button"
                  className={`jm-cq-chip ${selectedType === 'MCQ' ? 'jm-cq-chip--active' : ''}`}
                  onClick={() => onTypeChange(selectedType === 'MCQ' ? '' : 'MCQ')}
                >
                  MCQ
                </button>

                <button
                  type="button"
                  className={`jm-cq-chip ${selectedType === 'NUMERICAL' ? 'jm-cq-chip--active' : ''}`}
                  onClick={() => onTypeChange(selectedType === 'NUMERICAL' ? '' : 'NUMERICAL')}
                >
                  Numerical
                </button>

                {selectedTopic && (
                  <button
                    type="button"
                    className="jm-cq-chip jm-cq-chip--topic-clear"
                    onClick={() => onTopicChange('')}
                    title="Clear topic filter"
                  >
                    {selectedTopic} ×
                  </button>
                )}
              </div>

              {showFiltersDrawer && (
                <div className="jm-hub-card jm-cq-filters-drawer">
                  <div className="jm-cq-drawer-grid">
                    <div className="jm-field">
                      <label htmlFor="cq-topic">Topic</label>
                      <select
                        id="cq-topic"
                        className="jm-select"
                        value={selectedTopic}
                        onChange={(e) => onTopicChange(e.target.value)}
                      >
                        <option value="">All Topics</option>
                        {(chapterNode?.topics ?? []).map((t) => (
                          <option key={t.topic} value={t.topic}>
                            {t.topic} ({t.count})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="jm-field">
                      <label htmlFor="cq-diff">Difficulty</label>
                      <select
                        id="cq-diff"
                        className="jm-select"
                        value={selectedDifficulty}
                        onChange={(e) => onDifficultyChange(e.target.value)}
                      >
                        <option value="">All Levels</option>
                        <option value="Basic">Basic</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Count & Sort Header Row */}
              <div className="jm-cq-count-row">
                <span className="jm-cq-count-label">
                  All Questions ({total.toLocaleString()})
                </span>
                <button type="button" className="jm-cq-sort-link" onClick={cycleSortOrder}>
                  ⇅ {sortLabel}
                </button>
              </div>
            </div>

            {/* Numbered PYQ Rows List */}
            <section className="jm-cq-list" aria-label="Chapter PYQ List">
              {loading ? (
                <p className="jm-ch-empty">Loading questions…</p>
              ) : errorMessage ? (
                <div className="jm-hub-alert jm-ch-alert">
                  <strong>Unable to fetch questions:</strong> {errorMessage}
                </div>
              ) : items.length === 0 ? (
                <p className="jm-ch-empty">No questions match this filter combination.</p>
              ) : (
                items.map((q, idx) => {
                  const att = attempts[q.id];
                  const numLabel = String(offset + idx + 1).padStart(2, '0');
                  return (
                    <button
                      key={q.id}
                      type="button"
                      className="jm-cq-row"
                      onClick={() => setActiveIdx(idx)}
                    >
                      <div className="jm-cq-row-gutter">
                        <span className="jm-cq-row-num">{numLabel}</span>
                        {att ? (
                          <span
                            className={`jm-cq-row-mark ${att.is_correct ? 'jm-cq-row-mark--ok' : 'jm-cq-row-mark--err'}`}
                            aria-label={att.is_correct ? 'Correct' : 'Incorrect'}
                          >
                            {att.is_correct ? '✓' : '✕'}
                          </span>
                        ) : (
                          <span className="jm-cq-row-mark jm-cq-row-mark--idle" aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </div>

                      <div className="jm-cq-row-body">
                        <MathText text={q.content_latex} className="jm-cq-q-snippet" />
                        <div className="jm-cq-q-meta">
                          <span>
                            JEE Main {q.year ?? ''}
                            {q.shift ? ` (${q.shift})` : ''}
                          </span>
                          <span aria-hidden="true">•</span>
                          <span>{q.question_type}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </section>

            {/* Pagination Footer */}
            {total > pageSize && (
              <div className="jm-cq-pager-wrap">
                <div className="jm-toolbar">
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={offset === 0}
                    onClick={() => onPageChange(Math.max(0, offset - pageSize))}
                  >
                    Prev
                  </button>
                  <span className="jm-toolbar-count">
                    Page {Math.floor(offset / pageSize) + 1} of{' '}
                    {Math.max(1, Math.ceil(total / pageSize))}
                  </span>
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={offset + pageSize >= total}
                    onClick={() => onPageChange(offset + pageSize)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
