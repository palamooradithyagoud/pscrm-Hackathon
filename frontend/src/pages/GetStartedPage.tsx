import React, { useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRightCircleIcon,
  ChevronRightIcon,
  DoubtsIcon,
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
import '../styles/getStartedDesign.css';

// .gs-hero (380px) - .gs-sheet overlap (24px) - .gs-sticky-header height (84px) = 272px
const HEADER_COLLAPSE_Y = 272;
const DOCK_LIQUID_SPRING = { type: 'spring' as const, stiffness: 420, damping: 28, mass: 0.75 };

type DockTab = 'home' | 'play' | 'doubts' | 'mock';

const DOCK_ITEMS: Array<{ id: DockTab; label: string; Icon: React.FC<{ size?: number; color?: string }> }> = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'play', label: 'Play', Icon: PlayButtonIcon },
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

/** Layout-only mobile design shell rendered at /get-started. */
export const GetStartedPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DockTab>('home');
  const [showStickyPill, setShowStickyPill] = useState(false);
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();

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
      <main className="gs-phone-shell" aria-label="Get Started Design Shell">
        {/* Sticky Top Header (transparent over hero at top -> light magenta + center pill on scroll) */}
        <header className="gs-sticky-header" aria-hidden="true">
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

            <div className="gs-circle-slot gs-circle-slot--accent" />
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
        <section className="gs-sheet" aria-hidden="true">
          {/* Asymmetric 2-Column Bento Grid: 2 tall left + 3 stacked right */}
          <div className="gs-bento-grid">
            <div className="gs-bento-col gs-bento-col--left">
              <div className="gs-card" />
              <div className="gs-card" />
            </div>

            <div className="gs-bento-col gs-bento-col--right">
              <div className="gs-card" />
              <div className="gs-card" />
              <div className="gs-card" />
            </div>
          </div>

          {/* Secondary 2-Card Row */}
          <div className="gs-secondary-row">
            <div className="gs-feature-card">
              <div className="gs-feature-well" />
            </div>
            <div className="gs-feature-card gs-feature-card--tinted">
              <div className="gs-feature-well" />
            </div>
          </div>

          {/* Horizontal Quick Tile Strip */}
          <div className="gs-tile-strip">
            <div className="gs-tile-slot">
              <div className="gs-tile-box" />
            </div>
            <div className="gs-tile-slot">
              <div className="gs-tile-box gs-tile-box--circle" />
            </div>
            <div className="gs-tile-slot">
              <div className="gs-tile-box" />
            </div>
            <div className="gs-tile-slot">
              <div className="gs-tile-box" />
            </div>
            <div className="gs-tile-slot">
              <div className="gs-tile-box" />
            </div>
          </div>

          {/* Lower Section Row 1 */}
          <div className="gs-section-block">
            <div className="gs-section-rule">
              <span className="gs-section-diamond" />
              <span className="gs-section-line" />
            </div>
            <div className="gs-card-carousel">
              <div className="gs-wide-card" />
              <div className="gs-wide-card gs-wide-card--blue" />
            </div>
          </div>

          {/* Lower Section Row 2 */}
          <div className="gs-section-block">
            <div className="gs-section-rule">
              <span className="gs-section-diamond" />
              <span className="gs-section-line" />
            </div>
            <div className="gs-card-carousel">
              <div className="gs-wide-card gs-wide-card--amber" />
              <div className="gs-wide-card gs-wide-card--blue" />
            </div>
          </div>

          {/* Lower Section Row 3 */}
          <div className="gs-section-block">
            <div className="gs-section-rule">
              <span className="gs-section-diamond" />
              <span className="gs-section-line" />
            </div>
            <div className="gs-card-carousel">
              <div className="gs-wide-card gs-wide-card--blue" />
              <div className="gs-wide-card" />
            </div>
          </div>
        </section>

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
                  onClick={() => setActiveTab(id)}
                >
                  {isActive && (
                    <motion.span
                      layoutId="gs-dock-liquid-pill"
                      className="gs-dock-liquid-pill"
                      transition={prefersReduced ? { duration: 0.1 } : DOCK_LIQUID_SPRING}
                    />
                  )}
                  <motion.span
                    className="gs-dock-icon"
                    animate={{ scale: isActive ? 1.08 : 1 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.88 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                  >
                    <Icon size={22} />
                  </motion.span>
                </button>
              );
            })}
          </nav>
          <motion.button
            type="button"
            aria-label="Quick Action"
            className="gs-bottom-orb"
            whileHover={prefersReduced ? undefined : { scale: 1.04 }}
            whileTap={prefersReduced ? undefined : { scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
          >
            <div className="gs-bottom-orb-core" />
          </motion.button>
        </div>
      </main>
    </div>
  );
};
