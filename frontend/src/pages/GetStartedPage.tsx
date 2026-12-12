import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { AuthUser, getStoredAuthUser } from '../api/authApi';
import { ArcheryHeroAnimation } from '../components/ui/ArcheryHeroAnimation.jsx';
import { IdCardLanyard } from '../components/ui/IdCardLanyard';
import {
  ArrowRightCircleIcon,
  ChevronRightIcon,
  DoubtsIcon,
  EditSquareIcon,
  FlameStreakIcon,
  HomeIcon,
  MilestoneCrawlIcon,
  MilestoneFlagIcon,
  MilestoneJogIcon,
  MilestoneSprintIcon,
  MilestoneWalkIcon,
  MockIcon,
  PlayButtonIcon,
  SegmentedGoalRing,
  TrophyIcon,
} from '../components/ui/Icons';
import { JeeLessonTrendsCard } from '../components/ui/JeeLessonTrendsCard';
import { MuxVideoSection } from '../components/ui/MuxVideoSection';
import {
  DAILY_GOAL_EVENT,
  DailyGoalSnapshot,
  getDailyGoalSnapshot,
} from '../utils/dailyGoalProgress';
import {
  computeDaysLeft,
  formatExamDate,
  loadSavedExamDate,
  saveExamDate,
} from '../utils/examCountdown';
import '../styles/getStartedDesign.css';

// .gs-hero (380px) - .gs-sheet overlap (24px) - .gs-sticky-header height (84px) = 272px
const HEADER_COLLAPSE_Y = 272;

type DockTab = 'home' | 'play' | 'doubts' | 'mock';

const DOCK_ITEMS: Array<{ id: DockTab; label: string; Icon: React.FC<{ size?: number; color?: string }> }> = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'play', label: 'Trick Bits', Icon: PlayButtonIcon },
  { id: 'doubts', label: 'Doubts', Icon: DoubtsIcon },
  { id: 'mock', label: 'Mock', Icon: MockIcon },
];

const GOAL_MILESTONES: Array<{ id: string; Icon: React.FC<{ size?: number; className?: string }> }> = [
  { id: 'stage-1', Icon: MilestoneCrawlIcon },
  { id: 'stage-2', Icon: MilestoneWalkIcon },
  { id: 'stage-3', Icon: MilestoneJogIcon },
  { id: 'stage-4', Icon: MilestoneSprintIcon },
  { id: 'stage-5', Icon: MilestoneFlagIcon },
];

interface GetStartedPageProps {
  onOpenJeeMain?: () => void;
  onOpenDoubts?: () => void;
  onOpenAi?: () => void;
  onOpenFlashCards?: () => void;
  onOpenLearn?: () => void;
  onOpenMock?: () => void;
  onOpenRoadmaps?: () => void;
  onOpenFriendMock?: () => void;
  onLogout?: () => void;
}

/** Layout-only mobile design shell rendered at /get-started. */
export const GetStartedPage: React.FC<GetStartedPageProps> = ({
  onOpenJeeMain,
  onOpenDoubts,
  onOpenAi,
  onOpenFlashCards,
  onOpenLearn,
  onOpenMock,
  onOpenRoadmaps,
  onOpenFriendMock,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('home');

  if (activeTab === 'play') {
    return (
      <div className="gs-viewport">
        <main className="gs-phone-shell gs-phone-shell--reels" aria-label="RankUp Trick Bits Reels">
          <MuxVideoSection onBack={() => setActiveTab('home')} />
        </main>
      </div>
    );
  }

  return (
    <GetStartedHomeShell
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      onOpenJeeMain={onOpenJeeMain}
      onOpenDoubts={onOpenDoubts}
      onOpenAi={onOpenAi}
      onOpenFlashCards={onOpenFlashCards}
      onOpenLearn={onOpenLearn}
      onOpenMock={onOpenMock}
      onOpenRoadmaps={onOpenRoadmaps}
      onOpenFriendMock={onOpenFriendMock}
      onLogout={onLogout}
    />
  );
};

interface GetStartedHomeShellProps extends GetStartedPageProps {
  activeTab: DockTab;
  setActiveTab: React.Dispatch<React.SetStateAction<DockTab>>;
}

const GetStartedHomeShell: React.FC<GetStartedHomeShellProps> = ({
  activeTab,
  setActiveTab,
  onOpenJeeMain,
  onOpenDoubts,
  onOpenAi,
  onOpenFlashCards,
  onOpenLearn,
  onOpenMock,
  onOpenRoadmaps,
  onOpenFriendMock,
  onLogout,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuthUser());
  const [showStickyPill, setShowStickyPill] = useState(false);
  const [ntaFilled, setNtaFilled] = useState(false);
  const [learnFilled, setLearnFilled] = useState(false);
  const [examDate, setExamDate] = useState(loadSavedExamDate);
  const [dailyGoal, setDailyGoal] = useState<DailyGoalSnapshot>(() => getDailyGoalSnapshot());
  const scrollRef = useRef<HTMLDivElement>(null);
  const ntaTimerRef = useRef<number | null>(null);
  const learnTimerRef = useRef<number | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll({ container: scrollRef });
  const daysLeft = computeDaysLeft(examDate);
  const formattedExamDate = formatExamDate(examDate);
  const ActiveGoalIcon = GOAL_MILESTONES[dailyGoal.activeStageIndex]?.Icon ?? MilestoneCrawlIcon;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    const syncAuth = () => setAuthUser(getStoredAuthUser());
    syncAuth();
    window.addEventListener('storage', syncAuth);
    return () => window.removeEventListener('storage', syncAuth);
  }, [profileOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profileOpen]);

  useEffect(() => {
    const syncDailyGoal = () => setDailyGoal(getDailyGoalSnapshot());
    syncDailyGoal();
    window.addEventListener(DAILY_GOAL_EVENT, syncDailyGoal);
    window.addEventListener('storage', syncDailyGoal);
    window.addEventListener('focus', syncDailyGoal);
    const intervalId = window.setInterval(syncDailyGoal, 60_000);
    return () => {
      window.removeEventListener(DAILY_GOAL_EVENT, syncDailyGoal);
      window.removeEventListener('storage', syncDailyGoal);
      window.removeEventListener('focus', syncDailyGoal);
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (ntaTimerRef.current !== null) {
        window.clearTimeout(ntaTimerRef.current);
      }
      if (learnTimerRef.current !== null) {
        window.clearTimeout(learnTimerRef.current);
      }
    };
  }, []);

  const handleFilledCardClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    handler: (() => void) | undefined,
    isFilled: boolean,
    setFilled: React.Dispatch<React.SetStateAction<boolean>>,
    timerRef: React.MutableRefObject<number | null>,
  ) => {
    if (!handler || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (isFilled) {
      return;
    }
    setFilled(true);
    timerRef.current = window.setTimeout(() => {
      handler();
    }, 420);
  };

  const handleNtaCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleFilledCardClick(e, onOpenJeeMain, ntaFilled, setNtaFilled, ntaTimerRef);
  };

  const handleSimpleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    handler?: () => void,
  ) => {
    if (!handler || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    handler();
  };

  const handleFlashCardsClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleSimpleLinkClick(e, onOpenFlashCards);
  };

  const handleLearnClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    handleFilledCardClick(e, onOpenLearn, learnFilled, setLearnFilled, learnTimerRef);
  };

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const next = latest >= 200;
    if (next !== showStickyPill) {
      setShowStickyPill(next);
    }
  });

  const heroTintOpacity = useTransform(scrollY, [130, 250], [0, 1]);
  const stickyBgOpacity = useTransform(scrollY, [200, HEADER_COLLAPSE_Y], [0, 1]);
  const stickyRimOpacity = useTransform(scrollY, [HEADER_COLLAPSE_Y - 12, HEADER_COLLAPSE_Y], [0, 1]);
  const pillOpacity = useTransform(scrollY, [185, HEADER_COLLAPSE_Y], [0, 1]);
  const pillScale = useTransform(scrollY, [185, HEADER_COLLAPSE_Y], [0.92, 1]);
  const pillY = useTransform(scrollY, [185, HEADER_COLLAPSE_Y], [8, 0]);
  const heroDotsOpacity = useTransform(scrollY, [0, 90], [1, 0]);
  const heroDotsY = useTransform(scrollY, [0, 120], [0, -18]);
  const goalStripOpacity = useTransform(scrollY, [20, 145], [1, 0]);
  const goalStripY = useTransform(scrollY, [0, 145], [0, -10]);

  const studentName = authUser?.username?.trim() || 'Student';
  const studentEmail = authUser?.email?.trim() || 'student@rankup.in';

  return (
    <div className="gs-viewport">
      <main
        className="gs-phone-shell gs-phone-shell--drawer"
        aria-label="Get Started Design Shell"
      >
        {/* Background Magenta Profile Drawer (revealed as main app stage slides right & scales down) */}
        <aside
          className={`gs-profile-drawer ${profileOpen ? 'gs-profile-drawer--open' : ''}`}
          aria-hidden={!profileOpen}
          aria-label="Student Profile Drawer"
        >
          <div className="gs-drawer-top">
            <motion.h2
              className="gs-drawer-title"
              initial={false}
              animate={profileOpen ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              Profile
            </motion.h2>
            <button
              type="button"
              className="gs-drawer-close"
              onClick={() => setProfileOpen(false)}
              aria-label="Close profile menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 6L18 18M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="gs-drawer-card-stage">
            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  key="lanyard-pass"
                  className="gs-drawer-lanyard-motion"
                  initial={prefersReduced ? false : { opacity: 0, y: -28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -16 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                >
                  <IdCardLanyard
                    name={studentName}
                    email={studentEmail}
                    exam="JEE Mains"
                    anchorX="37.5%"
                    anchorY={58}
                    showHint
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            className="gs-drawer-bottom"
            initial={false}
            animate={profileOpen ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.28, delay: profileOpen ? 0.08 : 0 }}
          >
            <div className="gs-drawer-divider" />
            <button
              type="button"
              className="gs-drawer-logout"
              onClick={() => {
                setProfileOpen(false);
                onLogout?.();
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span>Logout</span>
            </button>
          </motion.div>
        </aside>

        {/* Main Mobile App Surface (slides right + scales down with rounded corners when profile drawer opens) */}
        <motion.div
          className={`gs-app-stage ${profileOpen ? 'gs-app-stage--shifted' : ''}`}
          initial={false}
          animate={
            profileOpen
              ? { x: '66%', scale: 0.83, borderRadius: 28 }
              : { x: '0%', scale: 1, borderRadius: 0 }
          }
          transition={
            prefersReduced
              ? { duration: 0 }
              : { type: 'spring', stiffness: 310, damping: 30, mass: 0.9 }
          }
        >
          {profileOpen && (
            <button
              type="button"
              className="gs-app-stage-scrim"
              onClick={() => setProfileOpen(false)}
              aria-label="Return to home screen"
            />
          )}

          {/* Sticky Top Header (transparent over hero at top -> light magenta + center pill on scroll) */}
          <header className="gs-sticky-header">
            <motion.div
              className="gs-sticky-backdrop"
              style={{ opacity: stickyBgOpacity }}
            />
            <motion.div
              className="gs-sticky-rim"
              style={{ opacity: stickyRimOpacity }}
            />
            <motion.div
              className="gs-sticky-feather"
              style={{ opacity: stickyRimOpacity }}
            />

            <div className="gs-sticky-controls">
              <motion.button
                type="button"
                className="gs-circle-slot gs-circle-slot--profile"
                onClick={() => setProfileOpen(true)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                whileTap={prefersReduced ? undefined : { scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 480, damping: 24 }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="8.5" r="3.6" stroke="#240f1b" strokeWidth="1.95" />
                  <path
                    d="M5.5 19.2C6.7 15.9 9.1 14.4 12 14.4C14.9 14.4 17.3 15.9 18.5 19.2"
                    stroke="#240f1b"
                    strokeWidth="1.95"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.button>

              <div className="gs-sticky-center">
                {/* Top Goal Milestone Strip (transparent, between both round dots) */}
                <motion.div
                  className="gs-goal-strip"
                  style={{ opacity: goalStripOpacity, y: goalStripY }}
                  title={`Today's progress: ${dailyGoal.solvedToday}/${dailyGoal.target} Qs solved (${dailyGoal.dateKey})`}
                >
                  <div className="gs-goal-summary">
                    <ChevronRightIcon size={13} className="gs-goal-chevron" />
                  </div>

                  <div className="gs-goal-progress">
                    <div className="gs-goal-icons">
                      {GOAL_MILESTONES.map(({ id, Icon }, idx) => {
                        const isActive = idx === dailyGoal.activeStageIndex;
                        const isReached = idx < dailyGoal.activeStageIndex;
                        return (
                          <div
                            key={id}
                            className={`gs-goal-icon-cell ${
                              isActive ? 'gs-goal-icon-cell--active' : isReached ? 'gs-goal-icon-cell--reached' : ''
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                        );
                      })}
                    </div>

                    <div className="gs-goal-track-row">
                      <div className="gs-goal-track-line">
                        <div
                          className="gs-goal-track-fill"
                          style={{ width: `${dailyGoal.progressPct}%` }}
                        />
                      </div>
                      {GOAL_MILESTONES.map(({ id }, idx) => {
                        const isActive = idx === dailyGoal.activeStageIndex;
                        const isReached = idx < dailyGoal.activeStageIndex;
                        return (
                          <div key={id} className="gs-goal-node-cell">
                            <span
                              className={`gs-goal-dot ${
                                isActive ? 'gs-goal-dot--active' : isReached ? 'gs-goal-dot--reached' : ''
                              }`}
                            />
                            <span className="gs-goal-tick" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  className={`gs-sticky-pill ${showStickyPill ? 'gs-sticky-pill--interactive' : ''}`}
                  style={{
                    opacity: pillOpacity,
                    scale: pillScale,
                    y: pillY,
                  }}
                >
                  <button
                    type="button"
                    className="gs-pill-goal"
                    onClick={() => onOpenJeeMain?.()}
                    aria-label={`My Daily Goal: ${dailyGoal.solvedToday} of ${dailyGoal.target} questions solved today`}
                  >
                    <div className="gs-pill-ring-wrap">
                      <SegmentedGoalRing size={28} progress={dailyGoal.progressRatio} />
                      <ActiveGoalIcon size={13} className="gs-pill-ring-icon" />
                    </div>
                    <div className="gs-pill-goal-copy">
                      <span className="gs-pill-goal-label">My Daily Goal</span>
                      <span className="gs-pill-goal-value">
                        <span>{dailyGoal.solvedToday}/{dailyGoal.target} Qs</span>
                        <ArrowRightCircleIcon size={11} />
                      </span>
                    </div>
                  </button>

                  <div className="gs-pill-chips">
                    <div
                      className="gs-pill-chip"
                      title={
                        dailyGoal.streakDays > 0
                          ? `${dailyGoal.streakDays} day streak`
                          : 'Solve questions daily to start a streak'
                      }
                    >
                      <FlameStreakIcon size={14} />
                      <ChevronRightIcon size={11} className="gs-pill-chip-arrow" />
                    </div>
                    <div
                      className="gs-pill-chip"
                      title={`${dailyGoal.goalDaysCompleted} day${dailyGoal.goalDaysCompleted === 1 ? '' : 's'} hit ${dailyGoal.target} Qs`}
                    >
                      <TrophyIcon size={13} color="#4a243b" strokeWidth={1.9} />
                      <ChevronRightIcon size={11} className="gs-pill-chip-arrow" />
                    </div>
                  </div>
                </motion.div>
              </div>

              <div className="gs-circle-slot gs-circle-slot--accent gs-circle-slot--brand" title="RankUp">
                <img src="/rankup-logo.png" alt="RankUp" className="gs-circle-logo" />
              </div>
            </div>
          </header>

          {/* Scrollable Body Inside App Stage */}
          <div ref={scrollRef} className="gs-app-scroll">
            {/* Top Hero Banner Surface */}
            <section className="gs-hero">
          <div className="gs-hero-archery-slot">
            <ArcheryHeroAnimation />
          </div>

          <motion.div
            className="gs-hero-collapse-tint"
            style={{ opacity: heroTintOpacity }}
            aria-hidden="true"
          />

          <motion.div
            className="gs-hero-dots"
            style={{ opacity: heroDotsOpacity, y: heroDotsY }}
            aria-hidden="true"
          >
            <span className="gs-hero-dot gs-hero-dot--active" />
            <span className="gs-hero-dot" />
            <span className="gs-hero-dot" />
            <span className="gs-hero-dot" />
            <span className="gs-hero-dot" />
          </motion.div>
        </section>

        {/* Overlapping Curved Light Sheet */}
        <section className="gs-sheet">
          {/* Asymmetric 2-Column Bento Grid: 1 big left square + 2 horizontal right */}
          <div className="gs-bento-grid">
                <div className="gs-bento-col gs-bento-col--left">
                  <div className="gs-card gs-card--countdown">
                    <div className="gs-countdown-head">
                      <div className="gs-countdown-title-row">
                        <img
                          src="/exam-logos/nta-gov.png"
                          alt="NTA"
                          className="gs-countdown-emblem"
                        />
                        <span className="gs-countdown-title">JEE Main 2027</span>
                      </div>

                      <label className="gs-countdown-date-wrap">
                        <span className="gs-countdown-date-text">{formattedExamDate}</span>
                        <EditSquareIcon size={12} className="gs-countdown-edit-icon" />
                        <input
                          type="date"
                          value={examDate}
                          onChange={(e) => {
                            if (e.target.value) {
                              setExamDate(e.target.value);
                              saveExamDate(e.target.value);
                            }
                          }}
                          className="gs-countdown-date-input"
                          aria-label="Edit target exam date"
                        />
                      </label>
                    </div>

                    <div className="gs-countdown-box">
                      <span className="gs-countdown-days">{daysLeft}</span>
                      <span className="gs-countdown-label">
                        Days
                        <br />
                        Left
                      </span>
                    </div>
                  </div>
                </div>

                <div className="gs-bento-col gs-bento-col--right">
                  <a
                    href="/jee-main"
                    aria-label="Open JEE Main"
                    className={`gs-card gs-card--nta ${ntaFilled ? 'gs-card--nta--filled' : ''}`}
                    onClick={handleNtaCardClick}
                  >
                    <div className="gs-card-nta-copy">
                      <span className="gs-card-nta-title">JEE MAIN</span>
                      <span className="gs-card-nta-sub">Practice</span>
                    </div>
                    <img
                      src="/exam-logos/nta-gov.png"
                      alt="NTA"
                      className="gs-card-corner-logo"
                    />
                  </a>
                  <a
                    href="/learn"
                    aria-label="Open Learn"
                    className={`gs-card gs-card--courses gs-card--courses-link ${
                      learnFilled ? 'gs-card--courses--filled' : ''
                    }`}
                    onClick={handleLearnClick}
                  >
                    <span className="gs-card-courses-title">Learn</span>
                    <img
                      src="/feature-art/courses-cap-book.png"
                      alt="Learn"
                      className="gs-card-courses-art"
                    />
                  </a>
                </div>
              </div>

              {/* Horizontal Quick Tile Strip */}
              <div className="gs-tile-strip">
                <div
                  className="gs-tile-slot"
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenFriendMock?.()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenFriendMock?.();
                    }
                  }}
                >
                  <div className="gs-tile-box">
                    <img
                      src="/feature-art/study-group.png"
                      alt="Friend Mock"
                      className="gs-tile-icon"
                    />
                  </div>
                  <span className="gs-tile-label">Friend Mock</span>
                </div>
                <div
                  className="gs-tile-slot"
                  role="button"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenRoadmaps?.()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenRoadmaps?.();
                    }
                  }}
                >
                  <div className="gs-tile-box gs-tile-box--circle">
                    <img
                      src="/feature-art/roadmaps.png"
                      alt="Roadmaps"
                      className="gs-tile-icon"
                    />
                  </div>
                  <span className="gs-tile-label">Roadmaps</span>
                </div>
                <div className="gs-tile-slot">
                  <div className="gs-tile-box">
                    <img
                      src="/feature-art/trends.png"
                      alt="Trends"
                      className="gs-tile-icon"
                    />
                  </div>
                  <span className="gs-tile-label">Trends</span>
                </div>
                <a
                  href="/flash-cards"
                  className="gs-tile-slot gs-tile-slot--link"
                  onClick={handleFlashCardsClick}
                  aria-label="Open Flash Cards"
                >
                  <div className="gs-tile-box">
                    <img
                      src="/feature-art/flash-cards.png"
                      alt="Flash Cards"
                      className="gs-tile-icon"
                    />
                  </div>
                  <span className="gs-tile-label">Flash Cards</span>
                </a>
                <div className="gs-tile-slot">
                  <div className="gs-tile-box">
                    <img
                      src="/feature-art/todo.png"
                      alt="To Do"
                      className="gs-tile-icon"
                    />
                  </div>
                  <span className="gs-tile-label">To Do</span>
                </div>
              </div>

          {/* JEE Lesson Trends Lilac Module */}
          <JeeLessonTrendsCard />
        </section>
          </div>

          {/* Floating Bottom Pill Dock & Action Orb */}
          <div className="gs-bottom-dock-wrap">
            <nav className="gs-bottom-dock" aria-label="App Navigation">
              {DOCK_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`gs-dock-slot ${isActive ? 'gs-dock-slot--active' : ''}`}
                    onClick={() => {
                      if (id === 'doubts' && onOpenDoubts) {
                        onOpenDoubts();
                        return;
                      }
                      if (id === 'mock' && onOpenMock) {
                        onOpenMock();
                        return;
                      }
                      setActiveTab(id);
                    }}
                  >
                    <motion.span
                      className="gs-dock-icon"
                      animate={{ scale: isActive ? 1.08 : 1 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.88 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    >
                      <Icon size={20} />
                    </motion.span>
                    <span className="gs-dock-label">{label}</span>
                  </button>
                );
              })}
            </nav>
            <motion.button
              type="button"
              aria-label="Ask RankUp AI"
              className="gs-bottom-orb"
              onClick={() => onOpenAi?.()}
              whileHover={prefersReduced ? undefined : { scale: 1.04 }}
              whileTap={prefersReduced ? undefined : { scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            >
              <div className="gs-bottom-orb-core" />
            </motion.button>
          </div>
        </motion.div>
      </main>
    </div>
  );
};
