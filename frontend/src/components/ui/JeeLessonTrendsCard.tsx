import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  JEE_LESSON_TRENDS,
  JEE_SUBJECTS,
  JeeLessonTrendItem,
  JeeSubject,
  WeightageTrendMode,
} from '../../data/jeeTrendsData';

const BAR_HEIGHTS: Record<WeightageTrendMode, [number, number, number, number]> = {
  increasing: [13, 20, 28, 36],
  decreasing: [36, 28, 20, 13],
};

const BAR_X = [6, 18, 30, 42] as const;
const BASE_Y = 50;

/** Animated 3D-lilac trend bar chart + zigzag arrow matching rising vs dropping weightage. */
const AnimatedWeightageChartIcon: React.FC<{ mode: WeightageTrendMode }> = ({ mode }) => {
  const prefersReduced = useReducedMotion();
  const isIncreasing = mode === 'increasing';
  const heights = BAR_HEIGHTS[mode];

  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 56 56"
      fill="none"
      className="gs-trend-chart-icon"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gs-lilac-bar-up" x1="0" y1="10" x2="0" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="55%" stopColor="#f3efff" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#dcd3ff" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="gs-lilac-bar-down" x1="0" y1="10" x2="0" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#efeaff" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#d4c9ff" stopOpacity="0.68" />
        </linearGradient>
        <linearGradient id="gs-lilac-arrow" x1="10" y1="6" x2="48" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f4f0ff" />
        </linearGradient>
      </defs>

      {heights.map((h, idx) => {
        const targetY = BASE_Y - h;
        const pulseOffset = idx % 2 === 0 ? -2.5 : 2;
        return (
          <motion.rect
            key={BAR_X[idx]}
            x={BAR_X[idx]}
            width="8.5"
            rx="2.6"
            fill={isIncreasing ? 'url(#gs-lilac-bar-up)' : 'url(#gs-lilac-bar-down)'}
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="0.7"
            initial={false}
            animate={
              prefersReduced
                ? { y: targetY, height: h }
                : {
                  y: [targetY, targetY + pulseOffset, targetY],
                  height: [h, Math.max(8, h - pulseOffset), h],
                }
            }
            transition={
              prefersReduced
                ? { duration: 0.25 }
                : {
                  y: {
                    duration: 2.2,
                    delay: idx * 0.14,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                  height: {
                    duration: 2.2,
                    delay: idx * 0.14,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  },
                }
            }
          />
        );
      })}

      {/* Animated zigzag trend arrow */}
      <motion.g
        key={mode}
        initial={prefersReduced ? false : { opacity: 0.2, x: isIncreasing ? -4 : -4, y: isIncreasing ? 4 : -4 }}
        animate={
          prefersReduced
            ? { opacity: 1, x: 0, y: 0 }
            : {
              opacity: 1,
              x: [0, 2, 0],
              y: isIncreasing ? [0, -2.5, 0] : [0, 2.5, 0],
            }
        }
        transition={
          prefersReduced
            ? { duration: 0.2 }
            : {
              opacity: { duration: 0.3 },
              x: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
              y: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            }
        }
      >
        {isIncreasing ? (
          <>
            <path
              d="M9 26 L22 16 L28 20 L44 7"
              stroke="url(#gs-lilac-arrow)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M36 6.5 H45 V15.5"
              stroke="url(#gs-lilac-arrow)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            <path
              d="M11 7 L25 18 L31 13 L45 25"
              stroke="url(#gs-lilac-arrow)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M37 25.5 H46 V16.5"
              stroke="url(#gs-lilac-arrow)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </motion.g>
    </svg>
  );
};

const CardBannerMotif: React.FC<{ motif: JeeLessonTrendItem['motif'] }> = ({ motif }) => {
  if (motif === 'orbit') {
    return (
      <svg className="gs-trend-motif" viewBox="0 0 180 110" fill="none" aria-hidden="true">
        <circle cx="136" cy="40" r="34" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        <ellipse cx="136" cy="40" rx="52" ry="18" transform="rotate(-24 136 40)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        <circle cx="136" cy="40" r="7" fill="rgba(255,255,255,0.35)" />
      </svg>
    );
  }
  if (motif === 'wave') {
    return (
      <svg className="gs-trend-motif" viewBox="0 0 180 110" fill="none" aria-hidden="true">
        <path d="M0 78 C36 44, 72 98, 114 54 C140 26, 162 46, 180 32" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
        <path d="M0 94 C42 62, 78 106, 120 70 C146 46, 166 64, 180 50" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" />
      </svg>
    );
  }
  if (motif === 'crystal') {
    return (
      <svg className="gs-trend-motif" viewBox="0 0 180 110" fill="none" aria-hidden="true">
        <polygon points="134,14 162,34 152,66 116,66 106,34" stroke="rgba(255,255,255,0.28)" strokeWidth="1.3" />
        <polygon points="134,26 150,38 144,56 124,56 118,38" stroke="rgba(255,255,255,0.2)" strokeWidth="1.1" />
      </svg>
    );
  }
  return (
    <svg className="gs-trend-motif" viewBox="0 0 180 110" fill="none" aria-hidden="true">
      <circle cx="130" cy="36" r="22" stroke="rgba(255,255,255,0.2)" strokeWidth="1.2" />
      <circle cx="152" cy="54" r="14" stroke="rgba(255,255,255,0.26)" strokeWidth="1.2" />
      <path d="M98 16 H172 M98 38 H172 M98 60 H172" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
    </svg>
  );
};

/** Full-width lilac JEE Lesson Trends module modeled after the travel drop carousel. */
export const JeeLessonTrendsCard: React.FC = () => {
  const [subject, setSubject] = useState<JeeSubject>('Physics');
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const risingItems = JEE_LESSON_TRENDS[subject].increasing.map((item) => ({
    ...item,
    trendMode: 'increasing' as WeightageTrendMode,
  }));
  const fallingItems = JEE_LESSON_TRENDS[subject].decreasing.map((item) => ({
    ...item,
    trendMode: 'decreasing' as WeightageTrendMode,
  }));
  const items = [...risingItems, ...fallingItems];
  const activeMode: WeightageTrendMode = items[activeIndex]?.trendMode ?? 'increasing';

  useEffect(() => {
    setActiveIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [subject]);

  const handleCycleSubject = () => {
    const nextIdx = (JEE_SUBJECTS.indexOf(subject) + 1) % JEE_SUBJECTS.length;
    setSubject(JEE_SUBJECTS[nextIdx]);
  };

  const handleToggleChartJump = () => {
    const el = carouselRef.current;
    if (!el || !el.firstElementChild) return;
    const cardWidth = (el.firstElementChild as HTMLElement).offsetWidth + 12;
    const targetIdx = activeMode === 'increasing' ? risingItems.length : 0;
    setActiveIndex(targetIdx);
    el.scrollTo({ left: targetIdx * cardWidth, behavior: 'smooth' });
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || !el.firstElementChild) return;
    const cardWidth = (el.firstElementChild as HTMLElement).offsetWidth + 12;
    const idx = Math.round(el.scrollLeft / cardWidth);
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  };

  return (
    <section className="gs-lilac-card" aria-label="Lesson trends in JEE">
      {/* Compact Header Row: Title + Subject Switcher on Left, Animated Bar Trend Icon on Right */}
      <div className="gs-trends-header">
        <div className="gs-trends-title-col">
          <p className="gs-trends-eyebrow">Lesson trends in JEE</p>
          <button
            type="button"
            className="gs-trends-subject-btn"
            onClick={handleCycleSubject}
            aria-label={`Selected subject ${subject}, tap to switch subject`}
          >
            <span className="gs-trends-subject-prefix">For </span>
            <span className="gs-trends-subject-name">{subject}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M7 10L12 15L17 10"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <button
          type="button"
          className="gs-trends-chart-wrap"
          onClick={handleToggleChartJump}
          aria-label={
            activeMode === 'increasing'
              ? 'Showing highest weightage trend, tap to jump to lowest weightage'
              : 'Showing lowest weightage trend, tap to jump to highest weightage'
          }
        >
          <AnimatedWeightageChartIcon mode={activeMode} />
        </button>
      </div>

      {/* Horizontal White Lesson Cards Carousel */}
      <div
        ref={carouselRef}
        className="gs-trends-carousel"
        onScroll={handleCarouselScroll}
      >
        {items.map((item) => {
          const cardIncreasing = item.trendMode === 'increasing';
          return (
            <article key={item.id} className="gs-trend-white-card">
              <div className="gs-trend-card-banner" style={{ background: item.bannerGradient }}>
                <CardBannerMotif motif={item.motif} />
                <div className="gs-trend-card-banner-copy">
                  <h3 className="gs-trend-chapter-title">{item.chapter}</h3>
                  <p className="gs-trend-chapter-sub">{item.unitTag}</p>
                </div>
              </div>

              <div className="gs-trend-card-meta">
                <div className="gs-trend-meta-left">
                  <span className="gs-trend-code">{item.code}</span>
                  <span className="gs-trend-shifts">{item.avgQuestions}</span>
                  <span
                    className={`gs-trend-yield ${cardIncreasing ? 'gs-trend-yield--up' : 'gs-trend-yield--down'}`}
                  >
                    {item.yieldLabel}
                  </span>
                </div>

                <div className="gs-trend-meta-right">
                  <span
                    className={`gs-trend-delta ${cardIncreasing ? 'gs-trend-delta--up' : 'gs-trend-delta--down'}`}
                  >
                    {cardIncreasing ? '↗' : '↘'} {item.deltaPercent}
                  </span>
                  <div className="gs-trend-weights">
                    <span className="gs-trend-prev">{item.prevWeightage}</span>
                    <span className="gs-trend-curr">{item.currWeightage}</span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Dynamic Pagination Indicator */}
      <div className="gs-trends-pager" aria-hidden="true">
        <span className="gs-trends-count">
          {activeIndex + 1}/{items.length}
        </span>
        <div className="gs-trends-dots">
          {items.map((item, idx) => (
            <span
              key={item.id}
              className={`gs-trends-dot ${idx === activeIndex ? 'gs-trends-dot--active' : ''}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
