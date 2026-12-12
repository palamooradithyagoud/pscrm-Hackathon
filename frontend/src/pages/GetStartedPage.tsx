import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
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
  onOpenMock,
  onOpenRoadmaps,
  onOpenFriendMock,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('home');
  const [showStickyPill, setShowStickyPill] = useState(false);
  const [ntaFilled, setNtaFilled] = useState(false);
  const [examDate, setExamDate] = useState(loadSavedExamDate);
  const ntaTimerRef = useRef<number | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const daysLeft = computeDaysLeft(examDate);
  const formattedExamDate = formatExamDate(examDate);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (ntaTimerRef.current !== null) {
        window.clearTimeout(ntaTimerRef.current);
      }
    };
  }, []);

  const handleNtaCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onOpenJeeMain || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    if (ntaFilled) {
      return;
    }
    setNtaFilled(true);
    ntaTimerRef.current = window.setTimeout(() => {
      onOpenJeeMain();
    }, 420);
  };

  const handleFlashCardsClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onOpenFlashCards || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onOpenFlashCards();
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

  return (
    <div className="gs-viewport">
      <main
        className={`gs-phone-shell ${activeTab === 'play' ? 'gs-phone-shell--reels' : ''}`}
        aria-label="Get Started Design Shell"
      >
        {activeTab === 'play' ? (
          <MuxVideoSection onBack={() => setActiveTab('home')} />
        ) : (
          <>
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
            <div className="gs-circle-slot" />

            <div className="gs-sticky-center">
              {/* Top Goal Milestone Strip (transparent, between both round dots) */}
              <motion.div
                className="gs-goal-strip"
                style={{ opacity: goalStripOpacity, y: goalStripY }}
              >
                <div className="gs-goal-summary">
                  <ChevronRightIcon size={13} className="gs-goal-chevron" />
                </div>

                <div className="gs-goal-progress">
                  <div className="gs-goal-icons">
                    {GOAL_MILESTONES.map(({ id, Icon }, idx) => (
                      <div
                        key={id}
                        className={`gs-goal-icon-cell ${idx === 0 ? 'gs-goal-icon-cell--active' : ''}`}
                      >
                        <Icon size={18} />
                      </div>
                    ))}
                  </div>

                  <div className="gs-goal-track-row">
                    <div className="gs-goal-track-line" />
                    {GOAL_MILESTONES.map(({ id }, idx) => (
                      <div key={id} className="gs-goal-node-cell">
                        <span className={`gs-goal-dot ${idx === 0 ? 'gs-goal-dot--active' : ''}`} />
                        <span className="gs-goal-tick" />
                      </div>
                    ))}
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
                <div className="gs-pill-goal">
                  <div className="gs-pill-ring-wrap">
                    <SegmentedGoalRing size={28} />
                    <MilestoneWalkIcon size={13} className="gs-pill-ring-icon" />
                  </div>
                  <div className="gs-pill-goal-copy">
                    <span className="gs-pill-goal-label">My Daily Goal</span>
                    <span className="gs-pill-goal-value">
                      <span>0/30 Qs</span>
                      <ArrowRightCircleIcon size={11} />
                    </span>
                  </div>
                </div>

                <div className="gs-pill-chips">
                  <div className="gs-pill-chip">
                    <FlameStreakIcon size={14} />
                    <ChevronRightIcon size={11} className="gs-pill-chip-arrow" />
                  </div>
                  <div className="gs-pill-chip">
                    <TrophyIcon size={13} color="#4a243b" strokeWidth={1.9} />
                    <ChevronRightIcon size={11} className="gs-pill-chip-arrow" />
                  </div>
                </div>
              </motion.div>
            </div>

            <button
              type="button"
              className="gs-circle-slot gs-circle-slot--accent gs-logout-btn"
              onClick={() => onLogout?.()}
              aria-label="Logout"
              title="Logout"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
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
          </div>
        </header>

        {/* Top Hero Banner Surface */}
        <section className="gs-hero" aria-hidden="true">
          <motion.div
            className="gs-hero-collapse-tint"
            style={{ opacity: heroTintOpacity }}
          />

          <motion.div
            className="gs-hero-dots"
            style={{ opacity: heroDotsOpacity, y: heroDotsY }}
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
                  <div className="gs-card gs-card--courses">
                    <span className="gs-card-courses-title">Learn</span>
                    <img
                      src="/feature-art/courses-cap-book.png"
                      alt="Learn"
                      className="gs-card-courses-art"
                    />
                  </div>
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
          </>
        )}

        {/* Floating Bottom Pill Dock & Action Orb (hidden inside full-screen Play Reels) */}
        {activeTab !== 'play' && (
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
        )}
      </main>
    </div>
  );
};
