import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  generateMockTest,
  MockGenerateResponse,
  MockSubmitResponse,
  startMistakeReplay,
  SubjectName,
  submitMockTest,
} from '../api/mocksApi';
import { addToDoubtQueue, FailureTag, getDoubtQuestionIds } from '../api/practiceApi';
import { MathText } from '../components/ui/MathText';
import { recordDailySolvedQuestions } from '../utils/dailyGoalProgress';
import '../styles/jeeMainPractice.css';

interface MockTestPageProps {
  onBack?: () => void;
}

const ALL_SUBJECTS: SubjectName[] = ['Physics', 'Chemistry', 'Mathematics'];
const ATTEMPT_STORAGE_KEY = 'pscmr_practice_attempts_v1';
const FAILURE_TAGS: FailureTag[] = [
  'Concept Gap',
  'Formula Forgot',
  'Calculation / Silly Mistake',
  'Time Trap',
];

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export const MockTestPage: React.FC<MockTestPageProps> = ({ onBack }) => {
  // Stage: setup | running | report
  const [stage, setStage] = useState<'setup' | 'running' | 'report'>('setup');

  // Builder state
  const [subjects, setSubjects] = useState<SubjectName[]>(['Physics', 'Chemistry', 'Mathematics']);
  const [questionsPerSubject, setQuestionsPerSubject] = useState<number>(25);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'unattempted' | 'attempted' | 'previously_wrong'>('all');
  const [difficulty, setDifficulty] = useState<string>('');
  const [questionType, setQuestionType] = useState<string>('');
  const [year, setYear] = useState<string>('');
  const [launchError, setLaunchError] = useState<string>('');
  const [launching, setLaunching] = useState<boolean>(false);

  // Active exam state
  const [activeMock, setActiveMock] = useState<MockGenerateResponse | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedReview, setMarkedReview] = useState<Set<string>>(new Set());
  const [perQuestionTime, setPerQuestionTime] = useState<Record<string, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Doubt queue integration
  const [doubtIds, setDoubtIds] = useState<Set<string>>(new Set());
  const [selectedTags, setSelectedTags] = useState<Record<string, FailureTag>>({});

  // Report state
  const [report, setReport] = useState<MockSubmitResponse | null>(null);
  const [autoSubmitReason, setAutoSubmitReason] = useState<string>('');
  const [awayCountdown, setAwayCountdown] = useState<number | null>(null);
  const [tabWarnings, setTabWarnings] = useState<number>(0);

  const lastTickRef = useRef<number>(Date.now());
  const autoSubmittedRef = useRef<boolean>(false);
  const awayIntervalRef = useRef<number | null>(null);
  const tabWarningsRef = useRef<number>(0);
  const handleFinishTestRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    getDoubtQuestionIds()
      .then((ids) => setDoubtIds(new Set(ids)))
      .catch(() => undefined);
  }, []);

  const realisticMinutes = Math.max(5, Math.round(subjects.length * questionsPerSubject * 2.4));

  const toggleSubject = (subj: SubjectName) => {
    setSubjects((prev) => {
      if (prev.includes(subj)) {
        return prev.length > 1 ? prev.filter((s) => s !== subj) : prev;
      }
      return [...prev, subj];
    });
  };

  const handleLaunch = async () => {
    setLaunchError('');
    setLaunching(true);
    try {
      let includeIds: string[] | null = null;
      let excludeIds: string[] | null = null;
      try {
        const localAttempts = JSON.parse(localStorage.getItem(ATTEMPT_STORAGE_KEY) || '{}') as Record<
          string,
          { is_correct: boolean }
        >;
        const ids = Object.keys(localAttempts);
        if (historyFilter === 'attempted') {
          includeIds = ids;
        } else if (historyFilter === 'unattempted' && ids.length > 0) {
          excludeIds = ids;
        } else if (historyFilter === 'previously_wrong') {
          includeIds = ids.filter((id) => !localAttempts[id].is_correct);
        }
      } catch {
        // ignore localStorage parse error
      }

      const data = await generateMockTest({
        mode: subjects.length === 3 && !difficulty && !questionType && !year && historyFilter === 'all' ? 'shift' : 'custom',
        subjects,
        questions_per_subject: questionsPerSubject,
        difficulty: difficulty || null,
        question_type: questionType || null,
        year: year ? Number(year) : null,
        history_filter: historyFilter,
        include_ids: includeIds,
        exclude_ids: excludeIds,
        duration_minutes: null,
      });

      setActiveMock(data);
      setCurrentIdx(0);
      setAnswers({});
      setMarkedReview(new Set());
      setPerQuestionTime({});
      setRemainingSeconds(data.duration_minutes * 60);
      setReport(null);
      setAutoSubmitReason('');
      setAwayCountdown(null);
      setTabWarnings(0);
      tabWarningsRef.current = 0;
      autoSubmittedRef.current = false;
      lastTickRef.current = Date.now();
      setStage('running');
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Unable to generate mock test.');
    } finally {
      setLaunching(false);
    }
  };

  const handleFinishTest = useCallback(async () => {
    if (!activeMock || submitting) return;
    setSubmitting(true);
    try {
      const totalDuration = activeMock.duration_minutes * 60;
      const elapsed = Math.max(0, totalDuration - remainingSeconds);
      const payload = activeMock.questions.map((q) => ({
        question_id: q.id,
        selected_answer: answers[q.id] || null,
        time_spent_seconds: perQuestionTime[q.id] || 0,
      }));
      const res = await submitMockTest(activeMock.attempt_id, payload, elapsed);
      const answeredIds = activeMock.questions
        .filter((q) => Boolean((answers[q.id] || '').trim()))
        .map((q) => q.id);
      recordDailySolvedQuestions(answeredIds);
      setReport(res);
      setStage('report');
    } finally {
      setSubmitting(false);
    }
  }, [activeMock, answers, perQuestionTime, remainingSeconds, submitting]);

  handleFinishTestRef.current = handleFinishTest;

  // Live countdown clock & per-question time tracking
  useEffect(() => {
    if (stage !== 'running' || !activeMock) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const currentQ = activeMock.questions[currentIdx];
      if (currentQ) {
        setPerQuestionTime((prev) => ({
          ...prev,
          [currentQ.id]: (prev[currentQ.id] || 0) + delta,
        }));
      }

      setRemainingSeconds((prev) => {
        const next = Math.max(0, prev - delta);
        if (next === 0 && !autoSubmittedRef.current) {
          autoSubmittedRef.current = true;
          setAutoSubmitReason('Exam time expired — auto-submitted.');
          handleFinishTest();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [stage, activeMock, currentIdx, handleFinishTest]);

  // Anti-cheat: 3-chance 5-second grace timer; 4th exit or >5s away auto-submits immediately
  useEffect(() => {
    if (stage !== 'running' || !activeMock) {
      if (awayIntervalRef.current !== null) {
        window.clearInterval(awayIntervalRef.current);
        awayIntervalRef.current = null;
      }
      setAwayCountdown(null);
      document.title = 'Mock Tests — RankUp';
      return;
    }

    const startAwayTimer = () => {
      if (autoSubmittedRef.current || awayIntervalRef.current !== null) return;

      // 4th exit (after 3 chances used) -> immediate auto-submit
      if (tabWarningsRef.current >= 3) {
        autoSubmittedRef.current = true;
        setAutoSubmitReason('Auto-submitted: exceeded the maximum 3 tab/window switch chances.');
        document.title = 'Mock Test Auto-Submitted — RankUp';
        handleFinishTestRef.current();
        return;
      }

      let secsLeft = 5;
      setAwayCountdown(secsLeft);
      document.title = `⚠ Return in ${secsLeft}s — Mock Test`;

      awayIntervalRef.current = window.setInterval(() => {
        secsLeft -= 1;
        if (secsLeft <= 0) {
          if (awayIntervalRef.current !== null) {
            window.clearInterval(awayIntervalRef.current);
            awayIntervalRef.current = null;
          }
          setAwayCountdown(null);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            setAutoSubmitReason('Auto-submitted: left the exam window for more than 5 seconds.');
            document.title = 'Mock Test Auto-Submitted — RankUp';
            handleFinishTestRef.current();
          }
        } else {
          setAwayCountdown(secsLeft);
          document.title = `⚠ Return in ${secsLeft}s — Mock Test`;
        }
      }, 1000);
    };

    const cancelAwayTimer = () => {
      if (awayIntervalRef.current !== null) {
        window.clearInterval(awayIntervalRef.current);
        awayIntervalRef.current = null;
        setAwayCountdown(null);
        const nextWarnings = tabWarningsRef.current + 1;
        tabWarningsRef.current = nextWarnings;
        setTabWarnings(nextWarnings);
        document.title = 'Mock Tests — RankUp';
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        startAwayTimer();
      } else {
        cancelAwayTimer();
      }
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', startAwayTimer);
    window.addEventListener('focus', cancelAwayTimer);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', startAwayTimer);
      window.removeEventListener('focus', cancelAwayTimer);
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (awayIntervalRef.current !== null) {
        window.clearInterval(awayIntervalRef.current);
        awayIntervalRef.current = null;
      }
      document.title = 'Mock Tests — RankUp';
    };
  }, [stage, activeMock]);

  const handleAddDoubt = async (qId: string) => {
    const tag = selectedTags[qId] || 'Concept Gap';
    await addToDoubtQueue(qId, tag);
    setDoubtIds((prev) => new Set(prev).add(qId));
  };

  const handleMistakeReplay = async () => {
    if (!report) return;
    const replay = await startMistakeReplay(report.attempt_id);
    setActiveMock(replay);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedReview(new Set());
    setPerQuestionTime({});
    setRemainingSeconds(replay.duration_minutes * 60);
    setReport(null);
    autoSubmittedRef.current = false;
    lastTickRef.current = Date.now();
    setStage('running');
  };

  const currentQuestion = activeMock?.questions[currentIdx] ?? null;
  const answeredCount = useMemo(
    () => (activeMock ? activeMock.questions.filter((q) => Boolean(answers[q.id]?.trim())).length : 0),
    [activeMock, answers],
  );

  // Categorize questions by Subject (Physics -> Chemistry -> Mathematics) and MCQ / Numerical sections
  const categorizedPalette = useMemo(() => {
    if (!activeMock) return [];
    const groups: Array<{
      subject: string;
      firstIdx: number;
      mcqs: Array<{ idx: number; id: string }>;
      numericals: Array<{ idx: number; id: string }>;
    }> = [];
    const bySubj = new Map<string, (typeof groups)[number]>();

    activeMock.questions.forEach((q, idx) => {
      let group = bySubj.get(q.subject);
      if (!group) {
        group = { subject: q.subject, firstIdx: idx, mcqs: [], numericals: [] };
        bySubj.set(q.subject, group);
        groups.push(group);
      }
      if (q.question_type === 'NUMERICAL') {
        group.numericals.push({ idx, id: q.id });
      } else {
        group.mcqs.push({ idx, id: q.id });
      }
    });
    return groups;
  }, [activeMock]);

  return (
    <div className="jm-viewport">
      <header className="jm-header">
        <div className="jm-header-inner">
          <div className="jm-brand-group">
            {onBack && stage !== 'running' && (
              <button type="button" className="jm-back-btn" onClick={onBack}>
                ← Back
              </button>
            )}
            <div className="jm-title-wrap">
              <h1>JEE MAIN Mock Tests</h1>
              <p>
                {stage === 'setup'
                  ? 'Custom & Full-Length Mocks • Subject-Wise Realistic Timers'
                  : stage === 'running' && activeMock
                  ? `${activeMock.title} • ${activeMock.total_questions} Questions`
                  : 'Post-Test Behavioral Diagnostics & Doubt Queue'}
              </p>
            </div>
          </div>

          {stage === 'running' && (
            <div className="jm-brand-group">
              <span
                className="jm-pill"
                style={{
                  fontSize: '14px',
                  padding: '6px 14px',
                  background: remainingSeconds <= 300 ? '#fef2f2' : '#ffffff',
                  color: remainingSeconds <= 300 ? '#b91c1c' : '#171717',
                }}
              >
                ⏱ {formatClock(remainingSeconds)}
              </span>
              <button
                type="button"
                className="jm-submit-btn"
                disabled={submitting}
                onClick={handleFinishTest}
              >
                {submitting ? 'Submitting...' : 'Submit Test'}
              </button>
            </div>
          )}

          {stage === 'report' && (
            <button type="button" className="jm-back-btn" onClick={() => setStage('setup')}>
              + New Mock Test
            </button>
          )}
        </div>
      </header>

      {stage === 'setup' && (
        <main className="jm-main">
          <div className="jm-grid-2" style={{ gap: '20px' }}>
            {/* Left Card: Subject & Realistic Timer */}
            <section className="jm-card">
              <div className="jm-sidebar-head">
                <h2>1. Subjects & Realistic Timer</h2>
                <span className="jm-pill">{realisticMinutes} mins</span>
              </div>

              <div className="jm-field">
                <label>Select Subjects (1, 2, or all 3)</label>
                <div className="jm-badges" style={{ gap: '8px', marginTop: '4px' }}>
                  {ALL_SUBJECTS.map((subj) => {
                    const active = subjects.includes(subj);
                    return (
                      <button
                        key={subj}
                        type="button"
                        className={`jm-opt-btn ${active ? 'jm-opt-btn--selected' : ''}`}
                        style={{ padding: '10px 14px', width: 'auto' }}
                        onClick={() => toggleSubject(subj)}
                      >
                        <span className="jm-opt-key">{active ? '✓' : '+'}</span>
                        <span>{subj}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="jm-field">
                <label htmlFor="m-qps">Questions Per Subject</label>
                <select
                  id="m-qps"
                  className="jm-select"
                  value={questionsPerSubject}
                  onChange={(e) => setQuestionsPerSubject(Number(e.target.value))}
                >
                  <option value={10}>10 per subject ({subjects.length * 10} total)</option>
                  <option value={15}>15 per subject ({subjects.length * 15} total)</option>
                  <option value={20}>20 per subject ({subjects.length * 20} total)</option>
                  <option value={25}>25 per subject — Standard JEE ({subjects.length * 25} total)</option>
                  <option value={30}>30 per subject ({subjects.length * 30} total)</option>
                </select>
              </div>

              <div className="jm-result-box jm-result-box--correct" style={{ background: '#fdf2f8', borderColor: '#fbcfe8', color: '#831843' }}>
                <strong>Realistic Exam Clock:</strong> {subjects.length} subject
                {subjects.length > 1 ? 's' : ''} selected → <strong>{realisticMinutes} minutes</strong>{' '}
                (auto-submits when time ends, or submit manually anytime).
              </div>
            </section>

            {/* Right Card: Segregation Filters */}
            <section className="jm-card">
              <div className="jm-sidebar-head">
                <h2>2. Question Segregation</h2>
                <span className="jm-pill">JEE Main</span>
              </div>

              <div className="jm-field">
                <label htmlFor="m-history">Attempt History</label>
                <select
                  id="m-history"
                  className="jm-select"
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value as typeof historyFilter)}
                >
                  <option value="all">All Verified Questions</option>
                  <option value="unattempted">Unattempted Questions Only</option>
                  <option value="attempted">Attempted Questions Only</option>
                  <option value="previously_wrong">Previously Incorrect Only</option>
                </select>
              </div>

              <div className="jm-grid-2">
                <div className="jm-field">
                  <label htmlFor="m-diff">Difficulty</label>
                  <select
                    id="m-diff"
                    className="jm-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                  >
                    <option value="">All Levels</option>
                    <option value="Basic">Basic</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="m-type">Question Type</label>
                  <select
                    id="m-type"
                    className="jm-select"
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value)}
                  >
                    <option value="">All (MCQ + Numerical)</option>
                    <option value="MCQ">MCQ Only</option>
                    <option value="NUMERICAL">NUMERICAL Only</option>
                  </select>
                </div>
              </div>

              <div className="jm-field">
                <label htmlFor="m-year">Year</label>
                <select
                  id="m-year"
                  className="jm-select"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                >
                  <option value="">All Years (2024 – 2026)</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
              </div>

              {launchError && (
                <div className="jm-result-box jm-result-box--wrong">{launchError}</div>
              )}

              <button
                type="button"
                className="jm-submit-btn"
                style={{ width: '100%', padding: '12px 18px', fontSize: '14px' }}
                disabled={launching}
                onClick={handleLaunch}
              >
                {launching ? 'Starting Mock Test...' : `Start Mock Test (${realisticMinutes} mins)`}
              </button>
            </section>
          </div>
        </main>
      )}

      {stage === 'running' && activeMock && currentQuestion && (
        <main className="jm-main">
          {awayCountdown !== null && (
            <div className="jm-result-box jm-result-box--wrong" style={{ fontWeight: 700 }}>
              ⚠ Tab/window switch detected! Returning to exam... Auto-submitting in {awayCountdown}s if you leave again.
            </div>
          )}
          {tabWarnings > 0 && awayCountdown === null && (
            <div className="jm-result-box" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: '12px', fontWeight: 700 }}>
              Proctoring Warning ({tabWarnings}/3 chances used):{' '}
              {tabWarnings >= 3
                ? 'Final warning — leaving the exam window again will auto-submit immediately!'
                : 'Return within 5 seconds if you switch tabs. On the 4th exit, the test auto-submits immediately.'}
            </div>
          )}
          {/* Subject Section Switcher */}
          <div className="jm-toolbar" style={{ padding: '10px 16px' }}>
            <div className="jm-badges" style={{ gap: '8px' }}>
              {categorizedPalette.map((grp) => {
                const isSubjActive = currentQuestion.subject === grp.subject;
                return (
                  <button
                    key={grp.subject}
                    type="button"
                    className={`jm-tab ${isSubjActive ? 'jm-tab--active' : ''}`}
                    style={{
                      padding: '6px 14px',
                      border: '1px solid #e5e5e7',
                      background: isSubjActive ? '#171717' : '#fafafa',
                      color: isSubjActive ? '#ffffff' : '#404040',
                    }}
                    onClick={() => setCurrentIdx(grp.firstIdx)}
                  >
                    <span>{grp.subject}</span>
                    <span className="jm-tab-badge">
                      {grp.mcqs.length + grp.numericals.length}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="jm-pill">
              {currentQuestion.question_type === 'NUMERICAL'
                ? 'Section B • Numerical'
                : 'Section A • MCQ'}
            </span>
          </div>

          <div className="jm-workspace jm-workspace--mock-test">
            {/* Main Question Area */}
            <section className="jm-card">
              <div className="jm-card-meta">
                <div className="jm-badges">
                  <span className="jm-badge">
                    Question {currentIdx + 1} / {activeMock.total_questions}
                  </span>
                  <span className="jm-badge jm-badge--subject">{currentQuestion.subject}</span>
                  <span className="jm-badge">
                    {currentQuestion.chapter} › {currentQuestion.topic}
                  </span>
                </div>
                <div className="jm-badges">
                  <span className="jm-badge jm-badge--warn">{currentQuestion.difficulty}</span>
                  <span className="jm-badge jm-badge--type">{currentQuestion.question_type}</span>
                  {currentQuestion.year && <span className="jm-badge">{currentQuestion.year}</span>}
                </div>
              </div>

              <MathText text={currentQuestion.content_latex} className="jm-question-body" />

              {currentQuestion.image_url && (
                <img src={currentQuestion.image_url} alt="Question diagram" className="jm-question-img" />
              )}

              {currentQuestion.question_type === 'MCQ' ? (
                <div className="jm-options-grid">
                  {(currentQuestion.options_json && Object.keys(currentQuestion.options_json).length > 0
                    ? Object.entries(currentQuestion.options_json)
                    : [
                        ['A', 'Option A (see image)'],
                        ['B', 'Option B (see image)'],
                        ['C', 'Option C (see image)'],
                        ['D', 'Option D (see image)'],
                      ]
                  ).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      className={`jm-opt-btn ${
                        answers[currentQuestion.id] === key ? 'jm-opt-btn--selected' : ''
                      }`}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: key }))
                      }
                    >
                      <span className="jm-opt-key">{key}.</span>
                      <MathText text={val} />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="jm-num-row">
                  <input
                    type="text"
                    className="jm-num-input"
                    placeholder="Enter numerical answer"
                    value={answers[currentQuestion.id] || ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                    }
                  />
                </div>
              )}

              <div className="jm-actions-row">
                <div className="jm-badges">
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    className="jm-page-btn"
                    onClick={() =>
                      setAnswers((prev) => {
                        const copy = { ...prev };
                        delete copy[currentQuestion.id];
                        return copy;
                      })
                    }
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="jm-page-btn"
                    onClick={() => {
                      setMarkedReview((prev) => {
                        const next = new Set(prev);
                        if (next.has(currentQuestion.id)) next.delete(currentQuestion.id);
                        else next.add(currentQuestion.id);
                        return next;
                      });
                      if (currentIdx + 1 < activeMock.total_questions) {
                        setCurrentIdx((i) => i + 1);
                      }
                    }}
                  >
                    {markedReview.has(currentQuestion.id) ? 'Unmark Review' : 'Mark & Next'}
                  </button>
                  <button
                    type="button"
                    className="jm-submit-btn"
                    onClick={() => {
                      if (currentIdx + 1 < activeMock.total_questions) {
                        setCurrentIdx((i) => i + 1);
                      }
                    }}
                  >
                    Save &amp; Next →
                  </button>
                </div>

                <div className="jm-doubt-controls">
                  <select
                    className="jm-tag-select"
                    value={selectedTags[currentQuestion.id] || 'Concept Gap'}
                    onChange={(e) =>
                      setSelectedTags((prev) => ({
                        ...prev,
                        [currentQuestion.id]: e.target.value as FailureTag,
                      }))
                    }
                  >
                    {FAILURE_TAGS.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`jm-doubt-btn ${doubtIds.has(currentQuestion.id) ? 'jm-doubt-btn--added' : ''}`}
                    onClick={() => handleAddDoubt(currentQuestion.id)}
                  >
                    {doubtIds.has(currentQuestion.id) ? 'In Doubt Queue ✓' : '+ Doubt Queue'}
                  </button>
                </div>
              </div>
            </section>

            {/* Right Categorized Question Palette */}
            <aside className="jm-sidebar jm-sidebar--mock">
              <div className="jm-sidebar-head">
                <h2>Question Palette</h2>
                <span className="jm-pill">
                  {answeredCount}/{activeMock.total_questions}
                </span>
              </div>

              {categorizedPalette.map((grp) => {
                const renderGrid = (items: Array<{ idx: number; id: string }>) => (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                      gap: '6px',
                    }}
                  >
                    {items.map(({ idx, id }) => {
                      const isCurrent = idx === currentIdx;
                      const isAnswered = Boolean(answers[id]?.trim());
                      const isMarked = markedReview.has(id);
                      let bg = '#f4f4f5';
                      let color = '#171717';
                      if (isMarked) {
                        bg = '#fef3c7';
                        color = '#b45309';
                      } else if (isAnswered) {
                        bg = '#d1fae5';
                        color = '#065f46';
                      }
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setCurrentIdx(idx)}
                          style={{
                            border: isCurrent ? '2px solid #db2777' : '1px solid #e5e5e7',
                            background: bg,
                            color,
                            borderRadius: '10px',
                            padding: '7px 0',
                            fontSize: '12px',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                );

                const subjItems = [...grp.mcqs, ...grp.numericals];
                const subjAttempted = subjItems.filter(({ id }) => Boolean(answers[id]?.trim())).length;
                const subjMarked = subjItems.filter(({ id }) => markedReview.has(id)).length;
                const subjUnattempted = subjItems.length - subjAttempted;

                return (
                  <div
                    key={grp.subject}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      paddingBottom: '12px',
                      borderBottom: '1px solid #f0f0f2',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '13px', color: '#171717' }}>{grp.subject}</strong>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: '#737373' }}>
                        {subjItems.length} Qs
                      </span>
                    </div>

                    <div className="jm-badges" style={{ gap: '5px' }}>
                      <span className="jm-badge jm-badge--correct" style={{ fontSize: '10px', padding: '2px 7px' }}>
                        Attempted: {subjAttempted}
                      </span>
                      <span className="jm-badge jm-badge--warn" style={{ fontSize: '10px', padding: '2px 7px' }}>
                        Marked: {subjMarked}
                      </span>
                      <span className="jm-badge" style={{ fontSize: '10px', padding: '2px 7px' }}>
                        Unattempted: {subjUnattempted}
                      </span>
                    </div>

                    {grp.mcqs.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#1d4ed8' }}>
                          Section A · MCQs ({grp.mcqs.length})
                        </span>
                        {renderGrid(grp.mcqs)}
                      </div>
                    )}

                    {grp.numericals.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '4px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#0e7490' }}>
                          Section B · Numerical ({grp.numericals.length})
                        </span>
                        {renderGrid(grp.numericals)}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="jm-badges" style={{ paddingTop: '4px' }}>
                <span className="jm-badge jm-badge--correct">Answered: {answeredCount}</span>
                <span className="jm-badge jm-badge--warn">Marked: {markedReview.size}</span>
                <span className="jm-badge">
                  Remaining: {activeMock.total_questions - answeredCount}
                </span>
              </div>
            </aside>
          </div>
        </main>
      )}

      {stage === 'report' && report && (
        <main className="jm-main">
          {autoSubmitReason && (
            <div className="jm-result-box jm-result-box--wrong" style={{ fontWeight: 700 }}>
              {autoSubmitReason}
            </div>
          )}
          <section className="jm-kpi-grid">
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Score</div>
              <div className="jm-kpi-value">
                {report.score} / {report.max_score}
              </div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Accuracy</div>
              <div className="jm-kpi-value">{report.accuracy}%</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Correct</div>
              <div className="jm-kpi-value">{report.correct_count}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Incorrect</div>
              <div className="jm-kpi-value">{report.incorrect_count}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Time Used</div>
              <div className="jm-kpi-value">{formatClock(report.total_time_seconds)}</div>
            </div>
          </section>

          <section className="jm-toolbar">
            <div className="jm-badges">
              <span className="jm-badge jm-badge--correct">
                Mastered: {report.diagnostics.mastered}
              </span>
              <span className="jm-badge jm-badge--warn">
                Time Sink: {report.diagnostics.time_sink}
              </span>
              <span className="jm-badge jm-badge--wrong">
                Impulsive Guess: {report.diagnostics.impulsive_guess}
              </span>
              <span className="jm-badge jm-badge--wrong">
                Conceptual Trap: {report.diagnostics.conceptual_trap}
              </span>
              {report.diagnostics.stamina_drop && (
                <span className="jm-badge jm-badge--wrong">Stamina Drop Detected</span>
              )}
            </div>
            {report.incorrect_count > 0 && (
              <button type="button" className="jm-submit-btn" onClick={handleMistakeReplay}>
                ⚡ Launch Mistake Replay ({report.incorrect_count} Qs)
              </button>
            )}
          </section>

          {/* Student Progress Report: Subject Breakdown + Weak Chapters/Topics + Action Plan */}
          <section className="jm-grid-2" style={{ gap: '20px' }}>
            <div className="jm-card">
              <div className="jm-sidebar-head">
                <h2>Subject-Wise Progress</h2>
                <span className="jm-pill">Breakdown</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {report.progress_report.subject_breakdown.map((sp) => (
                  <div
                    key={sp.subject}
                    style={{
                      border: '1px solid #e5e5e7',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '14px' }}>{sp.subject}</strong>
                      <span className="jm-badge jm-badge--subject">
                        Score: {sp.score} • {sp.accuracy}% Acc
                      </span>
                    </div>
                    <div className="jm-badges">
                      <span className="jm-badge jm-badge--correct">Correct: {sp.correct}</span>
                      <span className="jm-badge jm-badge--wrong">Wrong: {sp.incorrect}</span>
                      <span className="jm-badge">Skipped: {sp.skipped}</span>
                      <span className="jm-badge">Avg: {sp.avg_time_seconds}s/Q</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="jm-card">
              <div className="jm-sidebar-head">
                <h2>Action Plan &amp; Focus Areas</h2>
                <span className="jm-pill">Next Steps</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#262626' }}>
                {report.progress_report.action_plan.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>

              {report.progress_report.weak_areas.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                  <strong style={{ fontSize: '12px', color: '#525252', textTransform: 'uppercase' }}>
                    Chapters &amp; Topics Needing Improvement
                  </strong>
                  {report.progress_report.weak_areas.map((wa, i) => (
                    <div
                      key={`${wa.subject}-${wa.chapter}-${wa.topic}-${i}`}
                      style={{
                        border: '1px solid #fecaca',
                        background: '#fef2f2',
                        borderRadius: '12px',
                        padding: '10px 12px',
                        fontSize: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <strong>
                          {wa.subject} · {wa.chapter} › {wa.topic}
                        </strong>
                        <span className="jm-badge jm-badge--wrong">
                          {wa.accuracy}% Acc • {wa.mastery_tier}
                        </span>
                      </div>
                      <span style={{ color: '#7f1d1d' }}>{wa.recommendation}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="jm-feed">
            {report.questions.map((q, idx) => {
              const inDoubt = doubtIds.has(q.question_id);
              return (
                <article key={q.question_id} className="jm-card">
                  <div className="jm-card-meta">
                    <div className="jm-badges">
                      <span className="jm-badge">#{idx + 1}</span>
                      <span
                        className={`jm-badge ${
                          q.is_correct === true
                            ? 'jm-badge--correct'
                            : q.is_correct === false
                            ? 'jm-badge--wrong'
                            : ''
                        }`}
                      >
                        {q.is_correct === true
                          ? `Correct (+${q.marks_awarded})`
                          : q.is_correct === false
                          ? `Incorrect (${q.marks_awarded})`
                          : 'Skipped (0)'}
                      </span>
                      {q.behavior_tag && (
                        <span className="jm-badge jm-badge--warn">{q.behavior_tag}</span>
                      )}
                      <span className="jm-badge jm-badge--subject">{q.subject}</span>
                      <span className="jm-badge">
                        {q.chapter} › {q.topic}
                      </span>
                    </div>
                    <span className="jm-badge">
                      {q.time_spent_seconds}s (target {q.expected_time_seconds}s)
                    </span>
                  </div>

                  <MathText text={q.content_latex} className="jm-question-body" />

                  <div
                    className={`jm-result-box ${
                      q.is_correct === true
                        ? 'jm-result-box--correct'
                        : q.is_correct === false
                        ? 'jm-result-box--wrong'
                        : ''
                    }`}
                  >
                    <strong>
                      Your Answer: {q.selected_answer || '—'} • Correct Answer: {q.correct_answer}
                    </strong>
                    {q.solution_latex && (
                      <MathText text={q.solution_latex} className="jm-solution" />
                    )}
                  </div>

                  <div className="jm-actions-row">
                    <div className="jm-doubt-controls">
                      <select
                        className="jm-tag-select"
                        value={selectedTags[q.question_id] || 'Concept Gap'}
                        onChange={(e) =>
                          setSelectedTags((prev) => ({
                            ...prev,
                            [q.question_id]: e.target.value as FailureTag,
                          }))
                        }
                      >
                        {FAILURE_TAGS.map((tag) => (
                          <option key={tag} value={tag}>
                            {tag}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className={`jm-doubt-btn ${inDoubt ? 'jm-doubt-btn--added' : ''}`}
                        onClick={() => handleAddDoubt(q.question_id)}
                      >
                        {inDoubt ? 'In Doubt Queue ✓' : '+ Add to Doubt Queue'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </main>
      )}
    </div>
  );
};
