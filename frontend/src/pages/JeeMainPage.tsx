import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SimilarPyqItem } from '../api/aiApi';
import {
  addToDoubtQueue,
  checkPracticeAnswer,
  CheckAnswerResponse,
  DoubtCounts,
  DoubtFiltersResponse,
  DoubtItem,
  DoubtReviewResponse,
  FailureTag,
  getDoubtFilters,
  getDoubtQuestionIds,
  getDoubts,
  getPracticeFilters,
  getPracticeQuestions,
  PracticeFiltersResponse,
  QuestionItem,
  removeDoubt,
  reviewDoubt,
} from '../api/practiceApi';
import { HomeIcon } from '../components/ui/Icons';
import {
  ChapterPracticeLaunchFilter,
  JeeChapterDetailView,
} from '../components/ui/JeeChapterDetailView';
import { JeeChapterQuestionsView } from '../components/ui/JeeChapterQuestionsView';
import { JeeMainAnalysisView } from '../components/ui/JeeMainAnalysisView';
import {
  HubSubjectTarget,
  JeeMainHubOverview,
  PracticeAttemptRecord,
} from '../components/ui/JeeMainHubOverview';
import { JeeSubjectChaptersView } from '../components/ui/JeeSubjectChaptersView';
import { MathText } from '../components/ui/MathText';
import { PyqSolverCard } from '../components/ui/PyqSolverCard';
import { formatChapterTitle } from '../utils/chapterDisplay';
import { AiDoubtPage } from './AiDoubtPage';
import { recordDailySolvedQuestions } from '../utils/dailyGoalProgress';
import { loadSavedExamDate, saveExamDate } from '../utils/examCountdown';
import {
  playCorrectSound,
  playWrongSound,
  primeAudioFeedback,
} from '../utils/soundFeedback';
import '../styles/jeeMainPractice.css';

interface JeeMainPageProps {
  onBack?: () => void;
  initialTab?: 'practice' | 'doubts';
}

type HubTab = 'home' | HubSubjectTarget | 'analysis' | 'all-pyqs';

const PAGE_SIZE = 20;
const ATTEMPT_STORAGE_KEY = 'pscmr_practice_attempts_v1';
const FAILURE_TAGS: FailureTag[] = [
  'Concept Gap',
  'Formula Forgot',
  'Calculation / Silly Mistake',
  'Time Trap',
];

type AttemptMap = Record<string, PracticeAttemptRecord>;

function loadLocalAttempts(): AttemptMap {
  try {
    return JSON.parse(localStorage.getItem(ATTEMPT_STORAGE_KEY) || '{}') as AttemptMap;
  } catch {
    return {};
  }
}

function formatApiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Unable to reach FastAPI backend.';
  try {
    const parsed = JSON.parse(raw) as { detail?: unknown };
    if (typeof parsed.detail === 'string' && parsed.detail.trim()) {
      return parsed.detail;
    }
  } catch {
    // plain text error
  }
  return raw;
}

export const JeeMainPage: React.FC<JeeMainPageProps> = ({ onBack, initialTab = 'practice' }) => {
  const [activeTab, setActiveTab] = useState<'practice' | 'doubts'>(initialTab);
  const [hubTab, setHubTab] = useState<HubTab>('home');
  const [subjectViewMode, setSubjectViewMode] = useState<
    'chapters' | 'chapter-detail' | 'questions'
  >('chapters');
  const [questionsSubTab, setQuestionsSubTab] = useState<'all' | 'topics'>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [aiDoubtOpen, setAiDoubtOpen] = useState(false);
  const [selectedAiPyq, setSelectedAiPyq] = useState<SimilarPyqItem | null>(null);
  const [examDate, setExamDate] = useState<string>(loadSavedExamDate);

  useEffect(() => {
    setActiveTab(initialTab);
    if (initialTab === 'practice') {
      setHubTab('home');
      setSubjectViewMode('chapters');
      setFiltersOpen(false);
    }
  }, [initialTab]);

  // Shared Doubt IDs for badges
  const [doubtIds, setDoubtIds] = useState<Set<string>>(new Set());

  // Practice state
  const [pFilters, setPFilters] = useState<PracticeFiltersResponse | null>(null);
  const [pSubject, setPSubject] = useState('');
  const [pChapter, setPChapter] = useState('');
  const [pTopic, setPTopic] = useState('');
  const [pYear, setPYear] = useState('');
  const [pDifficulty, setPDifficulty] = useState('');
  const [pType, setPType] = useState('');
  const [pAttemptStatus, setPAttemptStatus] = useState('all');
  const [pOrder, setPOrder] = useState('default');
  const [pOffset, setPOffset] = useState(0);
  const [pTotal, setPTotal] = useState(0);
  const [pOrderApplied, setPOrderApplied] = useState('random');
  const [pItems, setPItems] = useState<QuestionItem[]>([]);
  const [pLoading, setPLoading] = useState(false);
  const [pError, setPError] = useState<string | null>(null);

  const [attempts, setAttempts] = useState<AttemptMap>(loadLocalAttempts);
  const attemptsRef = useRef<AttemptMap>(attempts);
  attemptsRef.current = attempts;
  const [selectedMcq, setSelectedMcq] = useState<Record<string, string>>({});
  const [numInputs, setNumInputs] = useState<Record<string, string>>({});
  const [checkResults, setCheckResults] = useState<Record<string, CheckAnswerResponse>>({});
  const [selectedTags, setSelectedTags] = useState<Record<string, FailureTag>>({});

  // Doubt Queue state
  const [dFilters, setDFilters] = useState<DoubtFiltersResponse | null>(null);
  const [dCounts, setDCounts] = useState<DoubtCounts>({
    total: 0,
    unresolved: 0,
    reviewed: 0,
    cleared: 0,
    due_today: 0,
  });
  const [dSubject, setDSubject] = useState('');
  const [dChapter, setDChapter] = useState('');
  const [dTopic, setDTopic] = useState('');
  const [dYear, setDYear] = useState('');
  const [dDifficulty, setDDifficulty] = useState('');
  const [dType, setDType] = useState('');
  const [dStatus, setDStatus] = useState('all');
  const [dTag, setDTag] = useState('');
  const [dOrder, setDOrder] = useState('fifo');
  const [dOffset, setDOffset] = useState(0);
  const [dTotal, setDTotal] = useState(0);
  const [dItems, setDItems] = useState<DoubtItem[]>([]);
  const [dLoading, setDLoading] = useState(false);
  const [dError, setDError] = useState<string | null>(null);

  const [dSelectedMcq, setDSelectedMcq] = useState<Record<string, string>>({});
  const [dNumInputs, setDNumInputs] = useState<Record<string, string>>({});
  const [dReviewResults, setDReviewResults] = useState<Record<string, DoubtReviewResponse>>({});

  const refreshDoubtIds = useCallback(async () => {
    try {
      const ids = await getDoubtQuestionIds();
      setDoubtIds(new Set(ids));
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    getPracticeFilters()
      .then((res) => {
        setPFilters(res);
        setPError(null);
      })
      .catch((err) => {
        setPError(formatApiError(err));
      });
    refreshDoubtIds();
  }, [refreshDoubtIds]);

  const pChapterOptions = useMemo(() => {
    if (!pFilters) return [];
    const subjects = pSubject
      ? pFilters.subjects.filter((s) => s.subject === pSubject)
      : pFilters.subjects;
    return subjects.flatMap((s) =>
      s.chapters.map((c) => {
        const displayTitle = formatChapterTitle(c.chapter, c);
        return {
          value: c.chapter,
          label: pSubject
            ? `${displayTitle} (${c.count})`
            : `${s.subject} › ${displayTitle} (${c.count})`,
          topics: c.topics,
        };
      }),
    );
  }, [pFilters, pSubject]);

  const pTopicOptions = useMemo(() => {
    if (!pChapter) return [];
    const match = pChapterOptions.find((c) => c.value === pChapter);
    return match ? match.topics : [];
  }, [pChapter, pChapterOptions]);

  const fetchPractice = useCallback(
    async (offsetVal: number) => {
      setPLoading(true);
      try {
        const params = new URLSearchParams({
          exam: 'JEE_MAIN',
          limit: String(PAGE_SIZE),
          offset: String(offsetVal),
          order: pOrder,
        });
        if (pSubject) params.set('subject', pSubject);
        if (pChapter) params.set('chapter', pChapter);
        if (pTopic) params.set('topic', pTopic);
        if (pYear) params.set('year', pYear);
        if (pDifficulty) params.set('difficulty', pDifficulty);
        if (pType) params.set('question_type', pType);

        const currentAttempts = attemptsRef.current;
        const attemptIds = Object.keys(currentAttempts);
        if (pAttemptStatus === 'attempted') {
          if (attemptIds.length === 0) {
            setPItems([]);
            setPTotal(0);
            setPLoading(false);
            return;
          }
          attemptIds.forEach((id) => params.append('include_ids', id));
        } else if (pAttemptStatus === 'unattempted') {
          attemptIds.forEach((id) => params.append('exclude_ids', id));
        } else if (pAttemptStatus === 'correct') {
          const ids = attemptIds.filter((id) => currentAttempts[id].is_correct);
          if (ids.length === 0) {
            setPItems([]);
            setPTotal(0);
            setPLoading(false);
            return;
          }
          ids.forEach((id) => params.append('include_ids', id));
        } else if (pAttemptStatus === 'wrong') {
          const ids = attemptIds.filter((id) => !currentAttempts[id].is_correct);
          if (ids.length === 0) {
            setPItems([]);
            setPTotal(0);
            setPLoading(false);
            return;
          }
          ids.forEach((id) => params.append('include_ids', id));
        }

        const data = await getPracticeQuestions(params);
        setPItems(data.items);
        setPTotal(data.total);
        setPOrderApplied(data.order_applied);
        setPError(null);
      } catch (err) {
        setPItems([]);
        setPTotal(0);
        setPError(formatApiError(err));
      } finally {
        setPLoading(false);
      }
    },
    [pSubject, pChapter, pTopic, pYear, pDifficulty, pType, pAttemptStatus, pOrder],
  );

  useEffect(() => {
    if (
      activeTab === 'practice' &&
      (hubTab === 'all-pyqs' ||
        ((hubTab === 'Physics' || hubTab === 'Chemistry' || hubTab === 'Mathematics') &&
          subjectViewMode === 'questions'))
    ) {
      fetchPractice(pOffset);
    }
  }, [activeTab, hubTab, subjectViewMode, pOffset, fetchPractice]);

  const handleSelectMcq = (qId: string, key: string) => {
    setSelectedMcq((prev) => ({ ...prev, [qId]: key }));
    setCheckResults((prev) => {
      if (!prev[qId] || prev[qId].is_correct) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handleChangeNumInput = (qId: string, val: string) => {
    setNumInputs((prev) => ({ ...prev, [qId]: val }));
    setCheckResults((prev) => {
      if (!prev[qId] || prev[qId].is_correct) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handleRetryQuestion = (qId: string) => {
    setCheckResults((prev) => {
      if (!prev[qId]) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
    setSelectedMcq((prev) => {
      if (!(qId in prev)) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
    setNumInputs((prev) => {
      if (!(qId in prev)) return prev;
      const next = { ...prev };
      delete next[qId];
      return next;
    });
  };

  const handlePracticeSubmit = async (q: QuestionItem) => {
    const answer = q.question_type === 'MCQ' ? selectedMcq[q.id] : (numInputs[q.id] || '').trim();
    if (!answer) return;
    primeAudioFeedback();
    const res = await checkPracticeAnswer(q.id, answer);
    if (res.is_correct) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    setCheckResults((prev) => ({ ...prev, [q.id]: res }));
    const nextAttempts: AttemptMap = {
      ...attempts,
      [q.id]: {
        is_correct: res.is_correct,
        selected_answer: answer,
        subject: q.subject,
        chapter: q.chapter,
        year: q.year,
      },
    };
    setAttempts(nextAttempts);
    localStorage.setItem(ATTEMPT_STORAGE_KEY, JSON.stringify(nextAttempts));
    recordDailySolvedQuestions([q.id]);
  };

  const handleOpenSubject = (subject: HubSubjectTarget, chapter = '') => {
    setHubTab(subject);
    setPSubject(subject);
    setPChapter(chapter);
    setPTopic('');
    setPYear('');
    setPType('');
    setPDifficulty('');
    setPAttemptStatus('all');
    setPOrder(chapter ? 'year_desc' : 'default');
    setPOffset(0);
    setQuestionsSubTab('all');
    setSubjectViewMode(chapter ? 'chapter-detail' : 'chapters');
    setFiltersOpen(false);
  };

  const handleLaunchChapterPractice = (filter: ChapterPracticeLaunchFilter) => {
    setQuestionsSubTab(filter.questionsTab ?? 'all');
    setPTopic(filter.topic ?? '');
    setPYear(filter.year ?? '');
    setPType(filter.questionType ?? '');
    setPDifficulty('');
    setPAttemptStatus(filter.attemptStatus ?? 'all');
    setPOrder(filter.order ?? 'year_desc');
    setPOffset(0);
    setSubjectViewMode('questions');
    setFiltersOpen(false);
  };

  const handleOpenAllPyqs = (attemptStatus = 'all') => {
    setHubTab('all-pyqs');
    setPSubject('');
    setPChapter('');
    setPTopic('');
    setPYear('');
    setPType('');
    setPDifficulty('');
    setPAttemptStatus(attemptStatus);
    setPOrder('default');
    setPOffset(0);
    setSubjectViewMode('questions');
    setFiltersOpen(false);
  };

  const activeSubjectData = useMemo(() => {
    if (hubTab !== 'Physics' && hubTab !== 'Chemistry' && hubTab !== 'Mathematics') {
      return undefined;
    }
    return pFilters?.subjects.find((s) => s.subject === hubTab);
  }, [pFilters, hubTab]);

  const activeChapterNode = useMemo(
    () => activeSubjectData?.chapters.find((c) => c.chapter === pChapter),
    [activeSubjectData, pChapter],
  );

  const activeChapterDisplay = useMemo(() => {
    if (hubTab === 'all-pyqs') return 'All JEE Main PYQs';
    if (!pChapter) return `${hubTab} · All Chapters`;
    const node = pFilters?.subjects
      .flatMap((s) => s.chapters)
      .find((c) => c.chapter === pChapter);
    return formatChapterTitle(pChapter, node);
  }, [hubTab, pChapter, pFilters]);

  const handleExamDateChange = (isoDate: string) => {
    setExamDate(isoDate);
    saveExamDate(isoDate);
  };

  const handleAddDoubt = async (qId: string) => {
    const tag = selectedTags[qId] || 'Concept Gap';
    await addToDoubtQueue(qId, tag);
    setDoubtIds((prev) => new Set(prev).add(qId));
  };

  // Doubt Queue fetching
  const loadDoubtMetadata = useCallback(async () => {
    try {
      const res = await getDoubtFilters();
      setDFilters(res);
      setDCounts(res.counts);
      setDError(null);
    } catch (err) {
      setDError(formatApiError(err));
    }
  }, []);

  const fetchDoubtsList = useCallback(
    async (offsetVal: number) => {
      setDLoading(true);
      try {
        const params = new URLSearchParams({
          exam: 'JEE_MAIN',
          limit: String(PAGE_SIZE),
          offset: String(offsetVal),
          order: dOrder,
          status: dStatus,
        });
        if (dSubject) params.set('subject', dSubject);
        if (dChapter) params.set('chapter', dChapter);
        if (dTopic) params.set('topic', dTopic);
        if (dYear) params.set('year', dYear);
        if (dDifficulty) params.set('difficulty', dDifficulty);
        if (dType) params.set('question_type', dType);
        if (dTag) params.set('failure_tag', dTag);

        const data = await getDoubts(params);
        setDItems(data.items);
        setDTotal(data.total);
        setDCounts(data.counts);
        setDError(null);
      } catch (err) {
        setDItems([]);
        setDTotal(0);
        setDError(formatApiError(err));
      } finally {
        setDLoading(false);
      }
    },
    [dSubject, dChapter, dTopic, dYear, dDifficulty, dType, dStatus, dTag, dOrder],
  );

  useEffect(() => {
    if (activeTab === 'doubts') {
      loadDoubtMetadata();
      fetchDoubtsList(dOffset);
    }
  }, [activeTab, dOffset, loadDoubtMetadata, fetchDoubtsList]);

  const dChapterOptions = useMemo(() => {
    if (!dFilters) return [];
    const subjects = dSubject
      ? dFilters.subjects.filter((s) => s.subject === dSubject)
      : dFilters.subjects;
    return subjects.flatMap((s) =>
      s.chapters.map((c) => ({
        value: c.chapter,
        label: dSubject ? `${c.chapter} (${c.count})` : `${s.subject} › ${c.chapter} (${c.count})`,
        topics: c.topics,
      })),
    );
  }, [dFilters, dSubject]);

  const dTopicOptions = useMemo(() => {
    if (!dChapter) return [];
    const match = dChapterOptions.find((c) => c.value === dChapter);
    return match ? match.topics : [];
  }, [dChapter, dChapterOptions]);

  const handleDoubtReview = async (d: DoubtItem) => {
    const answer =
      d.question_type === 'MCQ' ? dSelectedMcq[d.doubt_id] : (dNumInputs[d.doubt_id] || '').trim();
    if (!answer) return;
    const res = await reviewDoubt(d.doubt_id, answer);
    setDReviewResults((prev) => ({ ...prev, [d.doubt_id]: res }));
    recordDailySolvedQuestions([d.question_id]);
    await loadDoubtMetadata();
    await fetchDoubtsList(dOffset);
  };

  const handleRemoveDoubt = async (doubtId: string) => {
    await removeDoubt(doubtId);
    await refreshDoubtIds();
    await loadDoubtMetadata();
    await fetchDoubtsList(dOffset);
  };

  const yearSpanLabel =
    pFilters?.years && pFilters.years.length > 0
      ? `${Math.max(...pFilters.years)} - ${Math.min(...pFilters.years)} • ${pFilters.total_questions.toLocaleString()} Qs`
      : pError
        ? 'Database connection required'
        : 'Loading PYQs...';

  if (aiDoubtOpen && !selectedAiPyq) {
    return (
      <AiDoubtPage
        onBack={() => setAiDoubtOpen(false)}
        onSelectPyq={(pyq) => {
          setSelectedAiPyq(pyq);
          setAiDoubtOpen(false);
        }}
        onOpenPyqBank={() => {
          setAiDoubtOpen(false);
          setActiveTab('practice');
          handleOpenAllPyqs('all');
        }}
      />
    );
  }

  return (
    <div className="jm-viewport">
      {activeTab === 'doubts' ? (
        <header className="jm-header">
          <div className="jm-header-inner">
            <div className="jm-brand-group">
              {onBack && (
                <button type="button" className="jm-back-btn" onClick={onBack}>
                  ← Back
                </button>
              )}
              <div className="jm-title-wrap">
                <h1>Doubt Queue</h1>
              </div>
            </div>
            <button
              type="button"
              className="jm-ask-ai-pill"
              onClick={() => setAiDoubtOpen(true)}
            >
              Ask AI Doubt
            </button>
          </div>
        </header>
      ) : activeTab === 'practice' &&
        (hubTab === 'Physics' || hubTab === 'Chemistry' || hubTab === 'Mathematics') &&
        (subjectViewMode === 'chapter-detail' || subjectViewMode === 'questions') ? null : (
        <header className="jm-hub-header">
          <div className="jm-hub-header-inner">
            <div className="jm-hub-top-row">
              {onBack && (
                <button
                  type="button"
                  className="jm-hub-back-circle"
                  onClick={onBack}
                  aria-label="Back to Get Started"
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
              )}
              <button
                type="button"
                className="jm-ask-ai-pill"
                onClick={() => setAiDoubtOpen(true)}
              >
                Ask AI
              </button>
            </div>

            <div className="jm-hub-title-block">
              <h1>JEE Main</h1>
              <p>{yearSpanLabel}</p>
            </div>

            <nav className="jm-hub-nav" aria-label="JEE Main Sections">
              <button
                type="button"
                className={`jm-hub-nav-item ${hubTab === 'home' ? 'jm-hub-nav-item--active' : ''}`}
                onClick={() => setHubTab('home')}
              >
                <span className="jm-hub-nav-badge jm-hub-nav-badge--home">
                  <HomeIcon size={17} color="#ffffff" />
                </span>
                <span className="jm-hub-nav-label">Home</span>
              </button>

              <button
                type="button"
                className={`jm-hub-nav-item ${hubTab === 'Mathematics' ? 'jm-hub-nav-item--active' : ''}`}
                onClick={() => handleOpenSubject('Mathematics')}
              >
                <span className="jm-hub-nav-badge jm-hub-nav-badge--math">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="4" y="4" width="16" height="16" rx="3" stroke="#ffffff" strokeWidth="1.7" />
                    <path
                      d="M8.5 7.5V10.5M7 9H10M14 9H17M7.5 14.5L9.5 16.5M9.5 14.5L7.5 16.5M14 15.5H17"
                      stroke="#ffffff"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="jm-hub-nav-label">Math</span>
              </button>

              <button
                type="button"
                className={`jm-hub-nav-item ${hubTab === 'Physics' ? 'jm-hub-nav-item--active' : ''}`}
                onClick={() => handleOpenSubject('Physics')}
              >
                <span className="jm-hub-nav-badge jm-hub-nav-badge--phy">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <ellipse
                      cx="12"
                      cy="12"
                      rx="9"
                      ry="3.8"
                      transform="rotate(35 12 12)"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                    <ellipse
                      cx="12"
                      cy="12"
                      rx="9"
                      ry="3.8"
                      transform="rotate(-35 12 12)"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                    <circle cx="12" cy="12" r="2" fill="#ffffff" />
                  </svg>
                </span>
                <span className="jm-hub-nav-label">Phy</span>
              </button>

              <button
                type="button"
                className={`jm-hub-nav-item ${hubTab === 'Chemistry' ? 'jm-hub-nav-item--active' : ''}`}
                onClick={() => handleOpenSubject('Chemistry')}
              >
                <span className="jm-hub-nav-badge jm-hub-nav-badge--chem">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M9 3H15M10 3V8.5L5.4 16.8C4.8 17.9 5.6 19.3 6.9 19.3H17.1C18.4 19.3 19.2 17.9 18.6 16.8L14 8.5V3"
                      stroke="#ffffff"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M7.5 14H16.5" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="jm-hub-nav-label">Chem</span>
              </button>

              <button
                type="button"
                className={`jm-hub-nav-item ${hubTab === 'analysis' ? 'jm-hub-nav-item--active' : ''}`}
                onClick={() => setHubTab('analysis')}
              >
                <span className="jm-hub-nav-badge jm-hub-nav-badge--analysis">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M6 18V12M12 18V7M18 18V10"
                      stroke="#ffffff"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span className="jm-hub-nav-label">Analysis</span>
              </button>
            </nav>
          </div>
        </header>
      )}

      {activeTab === 'practice' && hubTab === 'home' ? (
        <main className="jm-hub-main">
          <JeeMainHubOverview
            filters={pFilters}
            attempts={attempts}
            examDate={examDate}
            onExamDateChange={handleExamDateChange}
            onOpenSubject={handleOpenSubject}
            onOpenAllPyqs={() => handleOpenAllPyqs('all')}
            onOpenAnalysis={() => setHubTab('analysis')}
            errorMessage={pError}
          />
        </main>
      ) : activeTab === 'practice' && hubTab === 'analysis' ? (
        <main className="jm-hub-main">
          <JeeMainAnalysisView
            filters={pFilters}
            attempts={attempts}
            onOpenSubject={(sub) => handleOpenSubject(sub)}
            onPracticeUnattempted={() => handleOpenAllPyqs('unattempted')}
          />
        </main>
      ) : activeTab === 'practice' &&
        (hubTab === 'Physics' || hubTab === 'Chemistry' || hubTab === 'Mathematics') &&
        subjectViewMode === 'chapters' ? (
        <main className="jm-hub-main jm-hub-main--chapters">
          <JeeSubjectChaptersView
            subject={hubTab}
            subjectData={activeSubjectData}
            attempts={attempts}
            onSelectChapter={(rawChapter) => handleOpenSubject(hubTab, rawChapter)}
            errorMessage={pError}
          />
        </main>
      ) : activeTab === 'practice' &&
        (hubTab === 'Physics' || hubTab === 'Chemistry' || hubTab === 'Mathematics') &&
        subjectViewMode === 'chapter-detail' ? (
        <JeeChapterDetailView
          subject={hubTab}
          chapter={pChapter}
          chapterNode={activeChapterNode}
          attempts={attempts}
          onBackToChapters={() => {
            setSubjectViewMode('chapters');
            setPChapter('');
            setPTopic('');
            setFiltersOpen(false);
          }}
          onStartPractice={handleLaunchChapterPractice}
        />
      ) : activeTab === 'practice' &&
        (hubTab === 'Physics' || hubTab === 'Chemistry' || hubTab === 'Mathematics') &&
        subjectViewMode === 'questions' ? (
        <JeeChapterQuestionsView
          subject={hubTab}
          chapter={pChapter}
          chapterNode={activeChapterNode}
          activeSubTab={questionsSubTab}
          onSubTabChange={setQuestionsSubTab}
          onBackToDetail={() => {
            setSubjectViewMode('chapter-detail');
            setPTopic('');
            setPYear('');
            setPType('');
            setPDifficulty('');
            setPAttemptStatus('all');
            setFiltersOpen(false);
          }}
          items={pItems}
          total={pTotal}
          loading={pLoading}
          errorMessage={pError}
          offset={pOffset}
          pageSize={PAGE_SIZE}
          onPageChange={setPOffset}
          selectedTopic={pTopic}
          selectedYear={pYear}
          selectedType={pType}
          selectedDifficulty={pDifficulty}
          attemptStatus={pAttemptStatus}
          sortOrder={pOrder}
          availableYears={pFilters?.years ?? [2026, 2025, 2024]}
          onTopicChange={(t) => {
            setPTopic(t);
            setPOffset(0);
          }}
          onYearChange={(y) => {
            setPYear(y);
            setPOffset(0);
          }}
          onTypeChange={(qt) => {
            setPType(qt);
            setPOffset(0);
          }}
          onDifficultyChange={(d) => {
            setPDifficulty(d);
            setPOffset(0);
          }}
          onAttemptStatusChange={(st) => {
            setPAttemptStatus(st);
            setPOffset(0);
          }}
          onSortOrderChange={(ord) => {
            setPOrder(ord);
            setPOffset(0);
          }}
          attempts={attempts}
          doubtIds={doubtIds}
          selectedMcq={selectedMcq}
          numInputs={numInputs}
          checkResults={checkResults}
          selectedTags={selectedTags}
          onSelectMcq={handleSelectMcq}
          onChangeNumInput={handleChangeNumInput}
          onSelectTag={(qId, tag) => setSelectedTags((prev) => ({ ...prev, [qId]: tag }))}
          onSubmitAnswer={handlePracticeSubmit}
          onRetryQuestion={handleRetryQuestion}
          onAddDoubt={handleAddDoubt}
        />
      ) : activeTab === 'practice' ? (
        <main className={`jm-main jm-main--hub-feed ${filtersOpen ? 'jm-main--hub-feed-wide' : ''}`}>
          <div className="jm-chapter-bar">
            <button
              type="button"
              className="jm-chapter-back-btn"
              onClick={() => {
                if (hubTab === 'all-pyqs') {
                  setHubTab('home');
                } else if (pChapter) {
                  setSubjectViewMode('chapter-detail');
                  setPTopic('');
                  setFiltersOpen(false);
                } else {
                  setSubjectViewMode('chapters');
                  setPChapter('');
                  setPTopic('');
                  setFiltersOpen(false);
                }
              }}
            >
              {hubTab === 'all-pyqs'
                ? '← Overview'
                : pChapter
                  ? '← Chapter'
                  : '← Chapters'}
            </button>

            <span className="jm-chapter-bar-title" title={activeChapterDisplay}>
              {activeChapterDisplay}
            </span>

            <button
              type="button"
              className={`jm-filters-toggle-btn ${filtersOpen ? 'jm-filters-toggle-btn--active' : ''}`}
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
            >
              {filtersOpen ? 'Hide Filters' : 'Filters'}
            </button>
          </div>

          <div className={`jm-workspace ${filtersOpen ? '' : 'jm-workspace--no-sidebar'}`}>
            {filtersOpen && (
              <aside className="jm-sidebar">
                <div className="jm-sidebar-head">
                  <h2>Segregate PYQs</h2>
                  <span className="jm-pill">{pOrderApplied}</span>
                </div>

                <div className="jm-field">
                  <label htmlFor="p-subject">1. Subject</label>
                  <select
                    id="p-subject"
                    className="jm-select"
                    value={pSubject}
                    onChange={(e) => {
                      setPSubject(e.target.value);
                      setPChapter('');
                      setPTopic('');
                      setPOffset(0);
                    }}
                  >
                    <option value="">All Subjects (Random)</option>
                    {pFilters?.subjects.map((s) => (
                      <option key={s.subject} value={s.subject}>
                        {s.subject} ({s.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="p-chapter">2. Chapter</label>
                  <select
                    id="p-chapter"
                    className="jm-select"
                    value={pChapter}
                    onChange={(e) => {
                      setPChapter(e.target.value);
                      setPTopic('');
                      setPOffset(0);
                    }}
                  >
                    <option value="">All Chapters</option>
                    {pChapterOptions.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="p-topic">3. Topic</label>
                  <select
                    id="p-topic"
                    className="jm-select"
                    value={pTopic}
                    onChange={(e) => {
                      setPTopic(e.target.value);
                      setPOffset(0);
                    }}
                  >
                    <option value="">All Topics</option>
                    {pTopicOptions.map((t) => (
                      <option key={t.topic} value={t.topic}>
                        {t.topic} ({t.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-grid-2">
                  <div className="jm-field">
                    <label htmlFor="p-year">Year</label>
                    <select
                      id="p-year"
                      className="jm-select"
                      value={pYear}
                      onChange={(e) => {
                        setPYear(e.target.value);
                        setPOffset(0);
                      }}
                    >
                      <option value="">All Years</option>
                      {pFilters?.years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="jm-field">
                    <label htmlFor="p-diff">Difficulty</label>
                    <select
                      id="p-diff"
                      className="jm-select"
                      value={pDifficulty}
                      onChange={(e) => {
                        setPDifficulty(e.target.value);
                        setPOffset(0);
                      }}
                    >
                      <option value="">All Levels</option>
                      {pFilters?.difficulties.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="jm-grid-2">
                  <div className="jm-field">
                    <label htmlFor="p-type">Type</label>
                    <select
                      id="p-type"
                      className="jm-select"
                      value={pType}
                      onChange={(e) => {
                        setPType(e.target.value);
                        setPOffset(0);
                      }}
                    >
                      <option value="">All Types</option>
                      {pFilters?.question_types.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="jm-field">
                    <label htmlFor="p-attempt">Attempt Status</label>
                    <select
                      id="p-attempt"
                      className="jm-select"
                      value={pAttemptStatus}
                      onChange={(e) => {
                        setPAttemptStatus(e.target.value);
                        setPOffset(0);
                      }}
                    >
                      <option value="all">All</option>
                      <option value="unattempted">Unattempted</option>
                      <option value="attempted">Attempted</option>
                      <option value="correct">Correct</option>
                      <option value="wrong">Incorrect</option>
                    </select>
                  </div>
                </div>

                <div className="jm-field">
                  <label htmlFor="p-order">Sort Order</label>
                  <select
                    id="p-order"
                    className="jm-select"
                    value={pOrder}
                    onChange={(e) => {
                      setPOrder(e.target.value);
                      setPOffset(0);
                    }}
                  >
                    <option value="default">Auto (Random if unfiltered)</option>
                    <option value="random">Always Random</option>
                    <option value="year_desc">Newest First (2026 → 2024)</option>
                    <option value="year_asc">Oldest First (2024 → 2026)</option>
                    <option value="difficulty">Difficulty (Basic → Advanced)</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="jm-reset-btn"
                  onClick={() => {
                    setPSubject(hubTab === 'all-pyqs' ? '' : hubTab);
                    setPChapter('');
                    setPTopic('');
                    setPYear('');
                    setPDifficulty('');
                    setPType('');
                    setPAttemptStatus('all');
                    setPOrder('default');
                    setPOffset(0);
                  }}
                >
                  Reset / Randomize
                </button>
              </aside>
            )}

            <section className="jm-feed">
              <div className="jm-toolbar">
                <div className="jm-toolbar-count">
                  Showing <strong>{pItems.length}</strong> of{' '}
                  <strong>{pTotal.toLocaleString()}</strong> matching questions
                </div>
                <div className="jm-pager">
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={pOffset === 0}
                    onClick={() => setPOffset((o) => Math.max(0, o - PAGE_SIZE))}
                  >
                    Prev
                  </button>
                  <span className="jm-toolbar-count">
                    Page {Math.floor(pOffset / PAGE_SIZE) + 1}
                  </span>
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={pOffset + PAGE_SIZE >= pTotal}
                    onClick={() => setPOffset((o) => o + PAGE_SIZE)}
                  >
                    Next
                  </button>
                </div>
              </div>

              {pLoading ? (
                <div className="jm-card">Loading questions...</div>
              ) : pError ? (
                <div className="jm-card">
                  <strong>Unable to fetch questions from backend:</strong> {pError}
                </div>
              ) : pItems.length === 0 ? (
                <div className="jm-card">No questions match this filter combination.</div>
              ) : (
                pItems.map((q, idx) => (
                  <PyqSolverCard
                    key={q.id}
                    question={q}
                    displayIndex={pOffset + idx + 1}
                    attempt={attempts[q.id]}
                    checkResult={checkResults[q.id]}
                    inDoubt={doubtIds.has(q.id)}
                    selectedMcqValue={selectedMcq[q.id]}
                    numInputValue={numInputs[q.id] || ''}
                    selectedTag={selectedTags[q.id] || 'Concept Gap'}
                    onSelectMcq={handleSelectMcq}
                    onChangeNumInput={handleChangeNumInput}
                    onSelectTag={(qId, tag) => setSelectedTags((prev) => ({ ...prev, [qId]: tag }))}
                    onSubmit={handlePracticeSubmit}
                    onAddDoubt={handleAddDoubt}
                  />
                ))
              )}
            </section>
          </div>
        </main>
      ) : (
        <main className="jm-main">
          <section className="jm-kpi-grid">
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Total in Queue</div>
              <div className="jm-kpi-value">{dCounts.total}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Unresolved</div>
              <div className="jm-kpi-value">{dCounts.unresolved}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Reviewed</div>
              <div className="jm-kpi-value">{dCounts.reviewed}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Cleared</div>
              <div className="jm-kpi-value">{dCounts.cleared}</div>
            </div>
            <div className="jm-kpi-card">
              <div className="jm-kpi-label">Due Today</div>
              <div className="jm-kpi-value">{dCounts.due_today}</div>
            </div>
          </section>

          <div className="jm-workspace">
            <aside className="jm-sidebar">
              <div className="jm-sidebar-head">
                <h2>Segregate Doubts</h2>
                <span className="jm-pill">{dOrder}</span>
              </div>

              <div className="jm-field">
                <label htmlFor="d-subject">1. Subject</label>
                <select
                  id="d-subject"
                  className="jm-select"
                  value={dSubject}
                  onChange={(e) => {
                    setDSubject(e.target.value);
                    setDChapter('');
                    setDTopic('');
                    setDOffset(0);
                  }}
                >
                  <option value="">All Subjects</option>
                  {dFilters?.subjects.map((s) => (
                    <option key={s.subject} value={s.subject}>
                      {s.subject} ({s.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="jm-field">
                <label htmlFor="d-chapter">2. Chapter</label>
                <select
                  id="d-chapter"
                  className="jm-select"
                  value={dChapter}
                  onChange={(e) => {
                    setDChapter(e.target.value);
                    setDTopic('');
                    setDOffset(0);
                  }}
                >
                  <option value="">All Chapters</option>
                  {dChapterOptions.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="jm-field">
                <label htmlFor="d-topic">3. Topic</label>
                <select
                  id="d-topic"
                  className="jm-select"
                  value={dTopic}
                  onChange={(e) => {
                    setDTopic(e.target.value);
                    setDOffset(0);
                  }}
                >
                  <option value="">All Topics</option>
                  {dTopicOptions.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic} ({t.count})
                    </option>
                  ))}
                </select>
              </div>

              <div className="jm-grid-2">
                <div className="jm-field">
                  <label htmlFor="d-year">Year</label>
                  <select
                    id="d-year"
                    className="jm-select"
                    value={dYear}
                    onChange={(e) => {
                      setDYear(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="">All Years</option>
                    {dFilters?.years.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="d-diff">Difficulty</label>
                  <select
                    id="d-diff"
                    className="jm-select"
                    value={dDifficulty}
                    onChange={(e) => {
                      setDDifficulty(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="">All Levels</option>
                    {dFilters?.difficulties.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="jm-grid-2">
                <div className="jm-field">
                  <label htmlFor="d-type">Type</label>
                  <select
                    id="d-type"
                    className="jm-select"
                    value={dType}
                    onChange={(e) => {
                      setDType(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="">All Types</option>
                    {dFilters?.question_types.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="d-status">Status</label>
                  <select
                    id="d-status"
                    className="jm-select"
                    value={dStatus}
                    onChange={(e) => {
                      setDStatus(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="unresolved">Unresolved</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="cleared">Cleared</option>
                    <option value="due_today">Due Today</option>
                  </select>
                </div>
              </div>

              <div className="jm-grid-2">
                <div className="jm-field">
                  <label htmlFor="d-tag">Failure Tag</label>
                  <select
                    id="d-tag"
                    className="jm-select"
                    value={dTag}
                    onChange={(e) => {
                      setDTag(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="">All Tags</option>
                    {FAILURE_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="jm-field">
                  <label htmlFor="d-order">Queue Order</label>
                  <select
                    id="d-order"
                    className="jm-select"
                    value={dOrder}
                    onChange={(e) => {
                      setDOrder(e.target.value);
                      setDOffset(0);
                    }}
                  >
                    <option value="fifo">FIFO (First In, First Out)</option>
                    <option value="lifo">Newest First (LIFO)</option>
                    <option value="due_first">Due Soonest First</option>
                  </select>
                </div>
              </div>

              <button
                type="button"
                className="jm-reset-btn"
                onClick={() => {
                  setDSubject('');
                  setDChapter('');
                  setDTopic('');
                  setDYear('');
                  setDDifficulty('');
                  setDType('');
                  setDStatus('all');
                  setDTag('');
                  setDOrder('fifo');
                  setDOffset(0);
                }}
              >
                Reset Filters
              </button>
            </aside>

            <section className="jm-feed">
              <div className="jm-toolbar">
                <div className="jm-toolbar-count">
                  Showing <strong>{dItems.length}</strong> of <strong>{dTotal}</strong> matching doubts
                </div>
                <div className="jm-pager">
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={dOffset === 0}
                    onClick={() => setDOffset((o) => Math.max(0, o - PAGE_SIZE))}
                  >
                    Prev
                  </button>
                  <span className="jm-toolbar-count">
                    Page {Math.floor(dOffset / PAGE_SIZE) + 1}
                  </span>
                  <button
                    type="button"
                    className="jm-page-btn"
                    disabled={dOffset + PAGE_SIZE >= dTotal}
                    onClick={() => setDOffset((o) => o + PAGE_SIZE)}
                  >
                    Next
                  </button>
                </div>
              </div>

              {dLoading ? (
                <div className="jm-card">Loading Doubt Queue...</div>
              ) : dError ? (
                <div className="jm-card">
                  <strong>Unable to load Doubt Queue:</strong> {dError}
                </div>
              ) : dItems.length === 0 ? (
                <div className="jm-card">
                  No doubts in this view. Add questions from the Practice PYQs tab using "+ Add to Doubt Queue".
                </div>
              ) : (
                dItems.map((d, idx) => {
                  const res = dReviewResults[d.doubt_id];
                  const opts =
                    d.question_type === 'MCQ'
                      ? d.options_json && Object.keys(d.options_json).length > 0
                        ? Object.entries(d.options_json)
                        : [
                          ['A', 'Option A (see image)'],
                          ['B', 'Option B (see image)'],
                          ['C', 'Option C (see image)'],
                          ['D', 'Option D (see image)'],
                        ]
                      : [];

                  return (
                    <article key={d.doubt_id} className="jm-card">
                      <div className="jm-card-meta">
                        <div className="jm-badges">
                          <span className="jm-badge">Queue #{dOffset + idx + 1}</span>
                          <span
                            className={`jm-badge ${d.status === 'cleared'
                              ? 'jm-badge--correct'
                              : d.status === 'reviewed'
                                ? 'jm-badge--warn'
                                : 'jm-badge--wrong'
                              }`}
                          >
                            {d.status} (streak {d.review_streak})
                          </span>
                          <span className="jm-badge jm-badge--warn">{d.failure_tag}</span>
                          <span className="jm-badge jm-badge--subject">{d.subject}</span>
                          <span className="jm-badge">
                            {d.chapter} › {d.topic}
                          </span>
                        </div>
                        <div className="jm-badges">
                          <span className="jm-badge jm-badge--type">{d.question_type}</span>
                          {d.year && <span className="jm-badge">{d.year}</span>}
                        </div>
                      </div>

                      <MathText text={d.content_latex} className="jm-question-body" />

                      {d.image_url && (
                        <img src={d.image_url} alt="Question diagram" className="jm-question-img" />
                      )}

                      {d.question_type === 'MCQ' ? (
                        <div className="jm-options-grid">
                          {opts.map(([key, val]) => (
                            <button
                              key={key}
                              type="button"
                              className={`jm-opt-btn ${dSelectedMcq[d.doubt_id] === key ? 'jm-opt-btn--selected' : ''
                                }`}
                              onClick={() =>
                                setDSelectedMcq((prev) => ({ ...prev, [d.doubt_id]: key }))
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
                            value={dNumInputs[d.doubt_id] || ''}
                            onChange={(e) =>
                              setDNumInputs((prev) => ({ ...prev, [d.doubt_id]: e.target.value }))
                            }
                          />
                        </div>
                      )}

                      <div className="jm-actions-row">
                        <button
                          type="button"
                          className="jm-submit-btn"
                          disabled={
                            d.question_type === 'MCQ'
                              ? !dSelectedMcq[d.doubt_id]
                              : !(dNumInputs[d.doubt_id] || '').trim()
                          }
                          onClick={() => handleDoubtReview(d)}
                        >
                          Retry &amp; Verify
                        </button>

                        <button
                          type="button"
                          className="jm-remove-btn"
                          onClick={() => handleRemoveDoubt(d.doubt_id)}
                        >
                          Remove from Queue
                        </button>
                      </div>

                      {res && (
                        <div
                          className={`jm-result-box ${res.is_correct ? 'jm-result-box--correct' : 'jm-result-box--wrong'
                            }`}
                        >
                          <strong>
                            {res.is_correct ? 'Correct!' : 'Incorrect'} — Answer: {res.correct_answer}{' '}
                            • Status: {res.status.toUpperCase()} (streak {res.review_streak})
                          </strong>
                          {res.solution_latex && (
                            <MathText text={res.solution_latex} className="jm-solution" />
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </section>
          </div>
        </main>
      )}

      {selectedAiPyq && (
        <div
          className="jm-sol-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Practice Selected PYQ"
          onClick={() => setSelectedAiPyq(null)}
        >
          <div className="jm-sol-similar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="jm-sol-modal-head">
              <div>
                <div className="jm-sol-modal-title">JEE Main PYQ</div>
                <div className="jm-sol-modal-sub">
                  {selectedAiPyq.subject} • {formatChapterTitle(selectedAiPyq.chapter)}
                </div>
              </div>
              <button
                type="button"
                className="jm-hub-back-circle"
                onClick={() => setSelectedAiPyq(null)}
                aria-label="Close question modal"
              >
                ✕
              </button>
            </div>

            <PyqSolverCard
              question={selectedAiPyq}
              displayIndex={1}
              attempt={attempts[selectedAiPyq.id]}
              checkResult={checkResults[selectedAiPyq.id]}
              inDoubt={doubtIds.has(selectedAiPyq.id)}
              selectedMcqValue={selectedMcq[selectedAiPyq.id]}
              numInputValue={numInputs[selectedAiPyq.id] || ''}
              selectedTag={selectedTags[selectedAiPyq.id] || 'Concept Gap'}
              onSelectMcq={handleSelectMcq}
              onChangeNumInput={handleChangeNumInput}
              onSelectTag={(qId, tag) =>
                setSelectedTags((prev) => ({ ...prev, [qId]: tag }))
              }
              onSubmit={handlePracticeSubmit}
              onAddDoubt={handleAddDoubt}
            />
          </div>
        </div>
      )}
    </div>
  );
};
