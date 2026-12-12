import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthUser } from '../api/authApi';
import {
  acceptFriendMockInvite,
  createFriendMockRoom,
  declineFriendMockInvite,
  fetchFriendMockOverview,
  fetchFriendMockResults,
  fetchFriendMockRoom,
  FriendMockOverview,
  FriendMockResultsResponse,
  FriendMockRoomDetail,
  startFriendMockRoom,
  submitFriendMockRoom,
} from '../api/friendMocksApi';
import { addToDoubtQueue, FailureTag, getDoubtQuestionIds } from '../api/practiceApi';
import { MathText } from '../components/ui/MathText';
import { recordDailySolvedQuestions } from '../utils/dailyGoalProgress';
import '../styles/friendMock.css';
import '../styles/jeeMainPractice.css';

const FAILURE_TAGS: FailureTag[] = [
  'Concept Gap',
  'Formula Forgot',
  'Calculation / Silly Mistake',
  'Time Trap',
];

interface FriendMockPageProps {
  user: AuthUser;
  initialInviteToken?: string | null;
  onConsumeInviteToken?: () => void;
  onBack?: () => void;
}

type SegTab = 'create' | 'invites' | 'rooms';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FriendMockPage: React.FC<FriendMockPageProps> = ({
  user,
  initialInviteToken,
  onConsumeInviteToken,
  onBack,
}) => {
  const [segTab, setSegTab] = useState<SegTab>('create');
  const [overview, setOverview] = useState<FriendMockOverview>({ incoming_invites: [], rooms: [] });
  const [activeRoom, setActiveRoom] = useState<FriendMockRoomDetail | null>(null);
  const [results, setResults] = useState<FriendMockResultsResponse | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  // Create form state
  const [title, setTitle] = useState('JEE Friend Mock Challenge');
  const [subject, setSubject] = useState('All');
  const [questionCount, setQuestionCount] = useState(15);
  const [inviteEmailsRaw, setInviteEmailsRaw] = useState('');

  // Live Test state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedReview, setMarkedReview] = useState<Set<string>>(() => new Set());
  const [perQuestionTime, setPerQuestionTime] = useState<Record<string, number>>({});
  const [doubtIds, setDoubtIds] = useState<Set<string>>(() => new Set());
  const [selectedTags, setSelectedTags] = useState<Record<string, FailureTag>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [awayCountdown, setAwayCountdown] = useState<number | null>(null);
  const [autoSubmitReason, setAutoSubmitReason] = useState<string | null>(null);
  const testStartRef = useRef<number>(Date.now());
  const lastTickRef = useRef<number>(Date.now());
  const timerStartedForRoomRef = useRef<string | null>(null);
  const awayIntervalRef = useRef<number | null>(null);
  const tabWarningsRef = useRef<number>(0);
  const autoSubmittedRef = useRef<boolean>(false);
  const handleSubmitPaperRef = useRef<() => void>(() => {});

  const loadOverview = useCallback(async () => {
    try {
      const data = await fetchFriendMockOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Friend Mocks.');
    }
  }, []);

  const openRoom = useCallback(async (roomId: string) => {
    setError('');
    try {
      const detail = await fetchFriendMockRoom(roomId);
      setActiveRoom(detail);
      if (detail.room.my_status === 'submitted' || detail.room.status === 'completed') {
        const resData = await fetchFriendMockResults(roomId);
        setResults(resData);
      } else {
        setResults(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open room.');
    }
  }, []);

  // Handle initial load + ?invite=token link
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadOverview();
      if (initialInviteToken && !cancelled) {
        try {
          const accepted = await acceptFriendMockInvite(initialInviteToken);
          onConsumeInviteToken?.();
          setNotice('Invitation accepted! You have joined the Friend Mock lobby.');
          await openRoom(accepted.room_id);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not accept invitation link.');
          onConsumeInviteToken?.();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialInviteToken, loadOverview, onConsumeInviteToken, openRoom]);

  // Poll lobby / results automatically so participants stay in sync without refreshing
  useEffect(() => {
    if (!activeRoom) return;
    const roomId = activeRoom.room.id;
    const isLobby = activeRoom.room.status === 'lobby';
    const waitingForPeers = Boolean(results && !results.all_submitted);
    if (!isLobby && !waitingForPeers) return;

    const id = window.setInterval(() => {
      if (isLobby) {
        void openRoom(roomId);
      } else if (waitingForPeers) {
        void fetchFriendMockResults(roomId)
          .then(setResults)
          .catch(() => undefined);
      }
    }, 3500);

    return () => window.clearInterval(id);
  }, [activeRoom, results, openRoom]);

  // Initialize countdown timer when room becomes active for the participant
  useEffect(() => {
    if (!activeRoom) return;
    const r = activeRoom.room;
    if (r.status === 'active' && r.my_status !== 'submitted' && timerStartedForRoomRef.current !== r.id) {
      timerStartedForRoomRef.current = r.id;
      testStartRef.current = Date.now();
      setTimeLeftSec(r.duration_minutes * 60);
      lastTickRef.current = Date.now();
      setCurrentIdx(0);
      setAnswers({});
      setMarkedReview(new Set());
      setPerQuestionTime({});
      setTabWarnings(0);
      tabWarningsRef.current = 0;
      setAwayCountdown(null);
      setAutoSubmitReason(null);
      autoSubmittedRef.current = false;
      void getDoubtQuestionIds()
        .then((ids) => setDoubtIds(new Set(ids)))
        .catch(() => undefined);
    }
  }, [activeRoom]);

  const handleSubmitPaper = useCallback(async () => {
    if (!activeRoom || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const elapsed = Math.max(1, Math.round((Date.now() - testStartRef.current) / 1000));
      const payload = {
        total_time_seconds: elapsed,
        answers: activeRoom.questions.map((q) => ({
          question_id: q.id,
          selected_answer: answers[q.id] || null,
          time_spent_seconds: perQuestionTime[q.id] || 0,
        })),
      };
      const resData = await submitFriendMockRoom(activeRoom.room.id, payload);
      const answeredIds = activeRoom.questions
        .filter((q) => Boolean((answers[q.id] || '').trim()))
        .map((q) => q.id);
      recordDailySolvedQuestions(answeredIds);
      setResults(resData);
      const updated = await fetchFriendMockRoom(activeRoom.room.id);
      setActiveRoom(updated);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  }, [activeRoom, answers, loadOverview, perQuestionTime, submitting]);

  handleSubmitPaperRef.current = handleSubmitPaper;

  const handleAddDoubt = async (qId: string) => {
    const tag = selectedTags[qId] || 'Concept Gap';
    try {
      await addToDoubtQueue(qId, tag);
      setDoubtIds((prev) => new Set(prev).add(qId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add to Doubt Queue.');
    }
  };

  // Countdown tick & accurate per-question time tracking during live test
  useEffect(() => {
    if (!activeRoom) return;
    if (activeRoom.room.status !== 'active' || activeRoom.room.my_status === 'submitted') return;
    if (timeLeftSec <= 0) return;

    const id = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const curQ = activeRoom.questions[currentIdx];
      if (curQ) {
        setPerQuestionTime((prev) => ({
          ...prev,
          [curQ.id]: (prev[curQ.id] || 0) + delta,
        }));
      }

      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void handleSubmitPaperRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeRoom, currentIdx, timeLeftSec]);

  // Anti-cheat: 3-chance 5-second grace timer; 4th exit or >5s away auto-submits immediately
  useEffect(() => {
    const running = Boolean(
      activeRoom &&
        activeRoom.room.status === 'active' &&
        activeRoom.room.my_status !== 'submitted' &&
        activeRoom.questions.length > 0,
    );
    if (!running) {
      if (awayIntervalRef.current !== null) {
        window.clearInterval(awayIntervalRef.current);
        awayIntervalRef.current = null;
      }
      setAwayCountdown(null);
      return;
    }

    const startAwayTimer = () => {
      if (autoSubmittedRef.current || awayIntervalRef.current !== null) return;

      if (tabWarningsRef.current >= 3) {
        autoSubmittedRef.current = true;
        setAutoSubmitReason('Auto-submitted: exceeded the maximum 3 tab/window switch chances.');
        handleSubmitPaperRef.current();
        return;
      }

      let secsLeft = 5;
      setAwayCountdown(secsLeft);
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
            handleSubmitPaperRef.current();
          }
        } else {
          setAwayCountdown(secsLeft);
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
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') startAwayTimer();
      else cancelAwayTimer();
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
    };
  }, [activeRoom]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const emails = inviteEmailsRaw
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (emails.length === 0) {
      setError('Please enter at least one friend email address to invite.');
      return;
    }

    setLoading(true);
    try {
      const detail = await createFriendMockRoom({
        title: title.trim() || 'JEE Friend Mock',
        subject,
        question_count: questionCount,
        invitee_emails: emails,
      });
      setActiveRoom(detail);
      setResults(null);
      setInviteEmailsRaw('');
      setNotice('Friend Mock room created & invitations sent!');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create Friend Mock room.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTest = async () => {
    if (!activeRoom) return;
    setLoading(true);
    setError('');
    try {
      const detail = await startFriendMockRoom(activeRoom.room.id);
      setActiveRoom(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start Friend Mock.');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvite = async (token: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await acceptFriendMockInvite(token);
      setNotice('Invitation accepted!');
      await loadOverview();
      await openRoom(res.room_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept invitation.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeclineInvite = async (token: string) => {
    await declineFriendMockInvite(token);
    await loadOverview();
  };

  const activeQuestion = useMemo(() => {
    if (!activeRoom || !activeRoom.questions.length) return null;
    return activeRoom.questions[currentIdx] || activeRoom.questions[0];
  }, [activeRoom, currentIdx]);

  const categorizedPalette = useMemo(() => {
    if (!activeRoom || !activeRoom.questions.length) return [];
    const bySubj: Record<
      string,
      {
        subject: string;
        firstIdx: number;
        mcqs: Array<{ idx: number; id: string }>;
        numericals: Array<{ idx: number; id: string }>;
      }
    > = {};
    activeRoom.questions.forEach((q, idx) => {
      if (!bySubj[q.subject]) {
        bySubj[q.subject] = { subject: q.subject, firstIdx: idx, mcqs: [], numericals: [] };
      }
      if (q.question_type === 'NUMERICAL') {
        bySubj[q.subject].numericals.push({ idx, id: q.id });
      } else {
        bySubj[q.subject].mcqs.push({ idx, id: q.id });
      }
    });
    const order: Record<string, number> = { Physics: 0, Chemistry: 1, Mathematics: 2 };
    return Object.values(bySubj).sort((a, b) => (order[a.subject] ?? 9) - (order[b.subject] ?? 9));
  }, [activeRoom]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => v && v.trim().length > 0).length,
    [answers],
  );

  const isInActiveTest = Boolean(
    activeRoom &&
      activeRoom.room.status === 'active' &&
      activeRoom.room.my_status !== 'submitted' &&
      activeRoom.questions.length > 0,
  );

  return (
    <div className={isInActiveTest ? 'jm-viewport' : 'fm-viewport'}>
      {isInActiveTest && activeRoom ? (
        <header className="jm-header">
          <div className="jm-header-inner">
            <div className="jm-header-left">
              <div className="jm-title">
                <h1>{activeRoom.room.title}</h1>
                <p>
                  Friend Mock ({activeRoom.room.subject}) • {activeRoom.questions.length} Questions
                </p>
              </div>
            </div>

            <div className="jm-badges">
              <span
                className="jm-pill"
                style={{
                  background: timeLeftSec <= 300 ? '#fee2e2' : '#ffffff',
                  color: timeLeftSec <= 300 ? '#b91c1c' : '#171717',
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '14px',
                  fontWeight: 800,
                }}
              >
                ⏱ {formatClock(timeLeftSec)}
              </span>
              <button
                type="button"
                className="jm-submit-btn"
                disabled={submitting}
                onClick={handleSubmitPaper}
              >
                {submitting ? 'Submitting...' : 'Submit Test'}
              </button>
            </div>
          </div>
        </header>
      ) : (
        <header className="fm-header">
          <div className="fm-header-inner">
            <div className="fm-header-left">
              <button
                type="button"
                className="fm-pill-btn"
                onClick={() => {
                  if (activeRoom) {
                    setActiveRoom(null);
                    setResults(null);
                    void loadOverview();
                  } else {
                    onBack?.();
                  }
                }}
              >
                ← Back
              </button>
              <h1>Friend Mock</h1>
            </div>

            <span className="fm-user-pill">
              {user.username} ({user.email})
            </span>
          </div>
        </header>
      )}

      <main className="fm-container">
        {error && <div className="fm-alert fm-alert--error">{error}</div>}
        {notice && <div className="fm-alert fm-alert--success">{notice}</div>}

        {/* Workspace Home: Segregated into 3 clear tabs */}
        {!activeRoom && (
          <>
            <div className="fm-seg-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={segTab === 'create'}
                className={`fm-seg-tab ${segTab === 'create' ? 'fm-seg-tab--active' : ''}`}
                onClick={() => setSegTab('create')}
              >
                Create &amp; Invite
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={segTab === 'invites'}
                className={`fm-seg-tab ${segTab === 'invites' ? 'fm-seg-tab--active' : ''}`}
                onClick={() => setSegTab('invites')}
              >
                Invitations
                {overview.incoming_invites.length > 0 && (
                  <span className="fm-badge-count">{overview.incoming_invites.length}</span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={segTab === 'rooms'}
                className={`fm-seg-tab ${segTab === 'rooms' ? 'fm-seg-tab--active' : ''}`}
                onClick={() => setSegTab('rooms')}
              >
                My Rooms ({overview.rooms.length})
              </button>
            </div>

            {segTab === 'create' && (
              <section className="fm-card">
                <h2>Create a Friend Mock &amp; Invite via Gmail</h2>
                <p className="fm-card-sub">
                  Everyone gets the exact same paper on their own device. Only you (the host) can start the test.
                </p>

                <form className="fm-form" onSubmit={handleCreateRoom}>
                  <div className="fm-grid-3">
                    <label className="fm-field">
                      <span>Mock Title</span>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                      />
                    </label>

                    <label className="fm-field">
                      <span>Subject</span>
                      <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                        <option value="All">All (Physics + Chemistry + Maths)</option>
                        <option value="Physics">Physics</option>
                        <option value="Chemistry">Chemistry</option>
                        <option value="Mathematics">Mathematics</option>
                      </select>
                    </label>

                    <label className="fm-field">
                      <span>Questions</span>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                      >
                        <option value={9}>9 Questions (~22 mins)</option>
                        <option value={15}>15 Questions (~36 mins)</option>
                        <option value={30}>30 Questions (~72 mins)</option>
                        <option value={45}>45 Questions (~108 mins)</option>
                        <option value={75}>75 Questions (180 mins)</option>
                      </select>
                    </label>
                  </div>

                  <label className="fm-field">
                    <span>Friend Gmail Addresses (comma or newline separated)</span>
                    <textarea
                      rows={3}
                      placeholder="friend1@gmail.com, friend2@gmail.com"
                      value={inviteEmailsRaw}
                      onChange={(e) => setInviteEmailsRaw(e.target.value)}
                      required
                    />
                  </label>

                  <button type="submit" className="fm-primary-btn" disabled={loading}>
                    {loading ? 'Creating Room & Sending Invites...' : 'Create Room & Send Gmail Invites →'}
                  </button>
                </form>
              </section>
            )}

            {segTab === 'invites' && (
              <section className="fm-card">
                <h2>Incoming Email Invitations</h2>
                <p className="fm-card-sub">
                  Collaboration invites sent to <strong>{user.email}</strong>.
                </p>
                {overview.incoming_invites.length === 0 ? (
                  <p className="fm-card-sub">No pending invitations right now.</p>
                ) : (
                  <div className="fm-list">
                    {overview.incoming_invites.map((inv) => (
                      <div key={inv.id} className="fm-row-card">
                        <div>
                          <div className="fm-row-title">{inv.room_title}</div>
                          <div className="fm-row-meta">
                            Invited by <strong>{inv.inviter_username}</strong> · {inv.subject} ·{' '}
                            {inv.question_count} Qs · {inv.duration_minutes} mins
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            className="fm-primary-btn"
                            onClick={() => handleAcceptInvite(inv.invite_token)}
                          >
                            Accept &amp; Join
                          </button>
                          <button
                            type="button"
                            className="fm-secondary-btn"
                            onClick={() => handleDeclineInvite(inv.invite_token)}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {segTab === 'rooms' && (
              <section className="fm-card">
                <h2>Your Friend Mock Rooms</h2>
                <p className="fm-card-sub">
                  Re-open lobbies, resume active tests, or view group leaderboards &amp; progress comparisons.
                </p>
                {overview.rooms.length === 0 ? (
                  <p className="fm-card-sub">No rooms yet. Create one in "Create &amp; Invite"!</p>
                ) : (
                  <div className="fm-list">
                    {overview.rooms.map((rm) => (
                      <div key={rm.id} className="fm-row-card">
                        <div>
                          <div className="fm-row-title">
                            {rm.title}{' '}
                            <span className={`fm-status-chip fm-status-chip--${rm.status}`}>
                              {rm.status}
                            </span>
                          </div>
                          <div className="fm-row-meta">
                            Host: {rm.host_username} {rm.is_host ? '(You)' : ''} · {rm.subject} ·{' '}
                            {rm.question_count} Qs · {rm.submitted_count}/{rm.participant_count} submitted
                          </div>
                        </div>
                        <button
                          type="button"
                          className="fm-primary-btn"
                          onClick={() => openRoom(rm.id)}
                        >
                          {rm.status === 'completed' || rm.my_status === 'submitted'
                            ? 'View Leaderboard & Report →'
                            : rm.status === 'active'
                            ? 'Enter Test →'
                            : 'Open Lobby →'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {/* Active Room: 1) Lobby */}
        {activeRoom && activeRoom.room.status === 'lobby' && (
          <section className="fm-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
              <div>
                <h2 style={{ marginBottom: '4px' }}>{activeRoom.room.title}</h2>
                <div className="fm-row-meta">
                  Code: <strong>{activeRoom.room.room_code}</strong> · {activeRoom.room.subject} ·{' '}
                  {activeRoom.room.question_count} Questions · {activeRoom.room.duration_minutes} mins
                </div>
              </div>
              {activeRoom.room.is_host ? (
                <button
                  type="button"
                  className="fm-primary-btn"
                  disabled={loading}
                  onClick={handleStartTest}
                >
                  {loading ? 'Starting...' : 'Start Mock Test for Everyone →'}
                </button>
              ) : (
                <span className="fm-status-chip fm-status-chip--lobby">
                  Waiting for {activeRoom.room.host_username} to start...
                </span>
              )}
            </div>

            <div className="fm-grid-2">
              <div>
                <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>
                  Joined Participants ({activeRoom.participants.length})
                </h3>
                <div className="fm-list">
                  {activeRoom.participants.map((p) => (
                    <div key={p.user_id} className="fm-row-card">
                      <div>
                        <div className="fm-row-title">
                          {p.username} {p.is_host ? '· Host' : ''}
                        </div>
                        <div className="fm-row-meta">{p.email}</div>
                      </div>
                      <span className="fm-status-chip fm-status-chip--active">Ready</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>
                  Email Invitations ({activeRoom.invites.length})
                </h3>
                <div className="fm-list">
                  {activeRoom.invites.map((inv) => (
                    <div key={inv.id} className="fm-row-card">
                      <div>
                        <div className="fm-row-title">{inv.invitee_email}</div>
                        <div className="fm-row-meta">Status: {inv.status}</div>
                      </div>
                      <button
                        type="button"
                        className="fm-secondary-btn"
                        onClick={() => {
                          void navigator.clipboard?.writeText(inv.invite_url);
                          setNotice(`Copied invite link for ${inv.invitee_email}`);
                        }}
                      >
                        Copy Link
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Active Room: 2) Shared Live Test — identical segregation & UI to Normal MockTestPage */}
        {isInActiveTest && activeQuestion && activeRoom && (
          <div className="jm-main" style={{ padding: 0 }}>
            {awayCountdown !== null && (
              <div className="jm-result-box jm-result-box--wrong" style={{ fontWeight: 700, marginBottom: '12px' }}>
                ⚠ Tab/window switch detected! Returning to exam... Auto-submitting in {awayCountdown}s if you leave again.
              </div>
            )}
            {tabWarnings > 0 && awayCountdown === null && (
              <div
                className="jm-result-box"
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  color: '#92400e',
                  fontSize: '12px',
                  fontWeight: 700,
                  marginBottom: '12px',
                }}
              >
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
                  const isSubjActive = activeQuestion.subject === grp.subject;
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
                {activeQuestion.question_type === 'NUMERICAL'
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
                      Question {currentIdx + 1} / {activeRoom.questions.length}
                    </span>
                    <span className="jm-badge jm-badge--subject">{activeQuestion.subject}</span>
                    <span className="jm-badge">
                      {activeQuestion.chapter} › {activeQuestion.topic}
                    </span>
                  </div>
                  <div className="jm-badges">
                    <span className="jm-badge jm-badge--warn">{activeQuestion.difficulty}</span>
                    <span className="jm-badge jm-badge--type">{activeQuestion.question_type}</span>
                    {activeQuestion.year && <span className="jm-badge">{activeQuestion.year}</span>}
                  </div>
                </div>

                <MathText text={activeQuestion.content_latex} className="jm-question-body" />

                {activeQuestion.image_url && (
                  <img
                    src={activeQuestion.image_url}
                    alt="Question diagram"
                    className="jm-question-img"
                  />
                )}

                {activeQuestion.question_type === 'MCQ' ? (
                  <div className="jm-options-grid">
                    {(activeQuestion.options_json &&
                    Object.keys(activeQuestion.options_json).length > 0
                      ? Object.entries(activeQuestion.options_json)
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
                          answers[activeQuestion.id] === key ? 'jm-opt-btn--selected' : ''
                        }`}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [activeQuestion.id]: key }))
                        }
                      >
                        <span className="jm-opt-key">{key}.</span>
                        <MathText text={String(val)} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="jm-num-row">
                    <input
                      type="text"
                      className="jm-num-input"
                      placeholder="Enter numerical answer"
                      value={answers[activeQuestion.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [activeQuestion.id]: e.target.value }))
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
                          delete copy[activeQuestion.id];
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
                          if (next.has(activeQuestion.id)) next.delete(activeQuestion.id);
                          else next.add(activeQuestion.id);
                          return next;
                        });
                        if (currentIdx + 1 < activeRoom.questions.length) {
                          setCurrentIdx((i) => i + 1);
                        }
                      }}
                    >
                      {markedReview.has(activeQuestion.id) ? 'Unmark Review' : 'Mark & Next'}
                    </button>
                    <button
                      type="button"
                      className="jm-submit-btn"
                      onClick={() => {
                        if (currentIdx + 1 < activeRoom.questions.length) {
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
                      value={selectedTags[activeQuestion.id] || 'Concept Gap'}
                      onChange={(e) =>
                        setSelectedTags((prev) => ({
                          ...prev,
                          [activeQuestion.id]: e.target.value as FailureTag,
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
                      className={`jm-doubt-btn ${
                        doubtIds.has(activeQuestion.id) ? 'jm-doubt-btn--added' : ''
                      }`}
                      onClick={() => handleAddDoubt(activeQuestion.id)}
                    >
                      {doubtIds.has(activeQuestion.id) ? 'In Doubt Queue ✓' : '+ Doubt Queue'}
                    </button>
                  </div>
                </div>
              </section>

              {/* Right Categorized Question Palette */}
              <aside className="jm-sidebar jm-sidebar--mock">
                <div className="jm-sidebar-head">
                  <h2>Question Palette</h2>
                  <span className="jm-pill">
                    {answeredCount}/{activeRoom.questions.length}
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
                            Section A • MCQs ({grp.mcqs.length})
                          </span>
                          {renderGrid(grp.mcqs)}
                        </div>
                      )}

                      {grp.numericals.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: '#7e22ce' }}>
                            Section B • Numerical ({grp.numericals.length})
                          </span>
                          {renderGrid(grp.numericals)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </aside>
            </div>
          </div>
        )}

        {/* Active Room: 3) Leaderboard & Comparative Progress Report */}
        {activeRoom && results && (
          <div>
            {autoSubmitReason && (
              <div className="fm-alert fm-alert--error">{autoSubmitReason}</div>
            )}
            {!results.all_submitted && (
              <div className="fm-alert fm-alert--info">
                Waiting for remaining participants ({results.submitted_count}/{results.total_participants} submitted). The full group comparison updates automatically as everyone finishes.
              </div>
            )}

            <section className="fm-card">
              <h2>Group Leaderboard — {results.room.title}</h2>
              <p className="fm-card-sub">
                Same paper ({results.room.question_count} Qs) · Ranked by Score, Accuracy &amp; Speed
              </p>

              <div className="fm-table-wrap">
                <table className="fm-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>Accuracy</th>
                      <th>C / W / U</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.leaderboard.map((entry) => (
                      <tr
                        key={entry.user_id}
                        style={{
                          background: entry.user_id === user.user_id ? '#fef9c3' : undefined,
                          fontWeight: entry.user_id === user.user_id ? 700 : 500,
                        }}
                      >
                        <td>#{entry.rank}</td>
                        <td>
                          {entry.username}
                          {entry.user_id === user.user_id ? ' (You)' : ''}
                        </td>
                        <td>
                          <span
                            className={`fm-status-chip ${
                              entry.status === 'submitted'
                                ? 'fm-status-chip--active'
                                : 'fm-status-chip--lobby'
                            }`}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td>
                          {entry.score} / {entry.max_score}
                        </td>
                        <td>{entry.accuracy}%</td>
                        <td>
                          {entry.correct_count} / {entry.wrong_count} / {entry.unattempted_count}
                        </td>
                        <td>{formatClock(entry.total_time_seconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {results.my_comparison && (
              <section className="fm-card">
                <h2>Your Progress Report &amp; Peer Comparison</h2>
                <p className="fm-card-sub">
                  Personalized breakdown for <strong>{user.username}</strong> compared against group average and each friend.
                </p>

                <div className="fm-grid-3" style={{ marginBottom: '20px' }}>
                  <div className="fm-stat-box">
                    <div className="fm-stat-val">
                      #{results.my_comparison.my_rank} / {results.my_comparison.total_participants}
                    </div>
                    <div className="fm-stat-lbl">Your Group Rank</div>
                  </div>
                  <div className="fm-stat-box">
                    <div className="fm-stat-val">
                      {results.my_comparison.my_score} vs {results.my_comparison.group_avg_score}
                    </div>
                    <div className="fm-stat-lbl">Your Score vs Group Avg</div>
                  </div>
                  <div className="fm-stat-box">
                    <div className="fm-stat-val">
                      {results.my_comparison.my_accuracy}% vs {results.my_comparison.group_avg_accuracy}%
                    </div>
                    <div className="fm-stat-lbl">Your Accuracy vs Group Avg</div>
                  </div>
                </div>

                {results.my_comparison.subject_comparisons.length > 0 && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>
                      Subject-wise Comparison
                    </h3>
                    <div className="fm-table-wrap">
                      <table className="fm-table">
                        <thead>
                          <tr>
                            <th>Subject</th>
                            <th>Your Score</th>
                            <th>Your Accuracy</th>
                            <th>Group Avg</th>
                            <th>Top Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.my_comparison.subject_comparisons.map((sc) => (
                            <tr key={sc.subject}>
                              <td><strong>{sc.subject}</strong></td>
                              <td>{sc.my_score} / {sc.max_score}</td>
                              <td>{sc.my_accuracy}%</td>
                              <td>{sc.group_avg_score}</td>
                              <td>{sc.top_score}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <h3 style={{ fontSize: '14px', marginBottom: '10px' }}>
                  Head-to-Head Comparison with Friends
                </h3>
                {results.my_comparison.peer_comparisons.length === 0 ? (
                  <p className="fm-card-sub">Waiting for friends to submit their papers for head-to-head comparison.</p>
                ) : (
                  <div className="fm-list">
                    {results.my_comparison.peer_comparisons.map((pc) => (
                      <div key={pc.peer_user_id} className="fm-row-card">
                        <div>
                          <div className="fm-row-title">You vs {pc.peer_username}</div>
                          <div className="fm-row-meta">{pc.summary_note}</div>
                        </div>
                        <div className="fm-row-meta" style={{ fontWeight: 700, color: '#0f172a' }}>
                          {pc.peer_username}: {pc.peer_score} pts ({pc.peer_accuracy}%)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
