import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  MotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { HERO_DATA, TRUSTED_BY_DATA } from '../../data/rankupData';
import { MinusIcon, PlusIcon } from '../ui/Icons';
import {
  BlurCharacters,
  BlurWords,
  Eyebrow,
  LEROVA_EASE,
  RollButton,
} from '../ui/MotionPrimitives';

interface FlyingExamBadgeProps {
  exam: { name: string; logoUrl: string };
  index: number;
  progress: MotionValue<number>;
  travel: { x: number; y: number };
  prefersReduced: boolean | null;
}

const FlyingExamBadge: React.FC<FlyingExamBadgeProps> = ({
  exam,
  index,
  progress,
  travel,
  prefersReduced,
}) => {
  const start = index * 0.05;
  const land = 0.7 + index * 0.04;
  const end = 0.88 + index * 0.03;
  const laneX = travel.x + index * 34;

  const y = useTransform(progress, [start, land, 1], [0, travel.y, travel.y]);
  const x = useTransform(progress, [start, land, end], [0, laneX, laneX - 110]);
  const scale = useTransform(progress, [start, land, end], [1, 1.15, 1.04]);
  const opacity = useTransform(progress, [0, land, end], [1, 1, 0]);

  return (
    <motion.div
      className="highlight-avatar"
      title={exam.name}
      style={prefersReduced ? undefined : { x, y, scale, opacity }}
    >
      <img src={exam.logoUrl} alt={exam.name} loading="eager" decoding="sync" />
    </motion.div>
  );
};

export const HeroSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const sourceRowRef = useRef<HTMLDivElement>(null);
  const tickerMaskRef = useRef<HTMLDivElement>(null);
  const [travel, setTravel] = useState({ x: 260, y: 215 });

  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const photoY = useTransform(scrollY, [0, 900], [0, 80]);
  const photoScale = useTransform(scrollY, [0, 900], [1.02, 1.12]);
  const headlineY = useTransform(scrollY, [0, 700], [0, -70]);
  const headlineOpacity = useTransform(scrollY, [160, 680], [1, 0]);

  const measureTravel = useCallback(() => {
    const sourceEl = sourceRowRef.current;
    const tickerEl = tickerMaskRef.current;
    if (!sourceEl || !tickerEl) return;
    const sRect = sourceEl.getBoundingClientRect();
    const tRect = tickerEl.getBoundingClientRect();
    const dy = tRect.top + tRect.height / 2 - (sRect.top + sRect.height / 2);
    const targetStreamLeft = tRect.left + Math.min(tRect.width * 0.28, 360);
    const dx = Math.max(24, targetStreamLeft - sRect.left);
    setTravel({ x: Math.round(dx), y: Math.round(dy) });
  }, []);

  useEffect(() => {
    measureTravel();
    const raf = requestAnimationFrame(measureTravel);
    const settledTimer = window.setTimeout(measureTravel, 1650);
    const ro = new ResizeObserver(measureTravel);
    if (sectionRef.current) ro.observe(sectionRef.current);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settledTimer);
      ro.disconnect();
    };
  }, [measureTravel]);

  const travelEnd = Math.max(260, Math.round(travel.y * 1.18));
  const rawFlight = useTransform(scrollY, [12, travelEnd], [0, 1]);
  const smoothFlight = useSpring(rawFlight, { stiffness: 120, damping: 24, mass: 0.65 });

  return (
    <section ref={sectionRef} id="top" className="section-container hero-section">
      {/* Main Hero Panel */}
      <div className="hero-panel">
        <div className="hero-bg-layer">
          <motion.div
            className="hero-photo-wrap"
            style={prefersReduced ? undefined : { y: photoY, scale: photoScale }}
          >
            <img
              src={HERO_DATA.photoUrl}
              alt="Learner studying in sunlit workspace"
              className="hero-photo"
            />
          </motion.div>
          <div className="hero-shade" />
          <div className="hero-shade-bottom" />
        </div>

        {/* Headline */}
        <motion.div
          className="hero-headline"
          style={prefersReduced ? undefined : { y: headlineY, opacity: headlineOpacity }}
        >
          <motion.div
            className="hero-eyebrow-wrap"
            initial={prefersReduced ? false : { opacity: 0.001, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: LEROVA_EASE }}
          >
            <Eyebrow label={HERO_DATA.eyebrow} variant="dark" />
          </motion.div>

          <BlurCharacters
            text={HERO_DATA.headlinePrimary}
            as="h1"
            className="preset-hero-display"
            startDelay={0.03}
          />
          <BlurWords
            text={HERO_DATA.headlineAccent}
            as="h2"
            className="preset-hero-serif"
            trigger="mount"
            stagger={0.09}
            yOffset={30}
          />

          <motion.div
            className="hero-actions"
            initial={prefersReduced ? false : { opacity: 0.001, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.9, ease: LEROVA_EASE }}
          >
            <RollButton label={HERO_DATA.primaryCta} variant="white" href="#featured" />
            <RollButton label={HERO_DATA.secondaryCta} variant="glass" href="#how-it-works" />
          </motion.div>
        </motion.div>

        {/* Bottom Description & 4 Highlight Cards */}
        <div className="hero-bottom">
          <motion.div
            className="hero-description"
            initial={prefersReduced ? false : { opacity: 0.001, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.9, ease: LEROVA_EASE }}
          >
            <p className="preset-body-lg" style={{ color: 'var(--token-surface-white)' }}>
              {HERO_DATA.description}
            </p>
          </motion.div>

          <div className="hero-highlights">
            {/* Primary Open Highlight Card */}
            <motion.div
              className="highlight-card-open"
              initial={prefersReduced ? false : { opacity: 0.001, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.9, ease: LEROVA_EASE }}
              onAnimationComplete={measureTravel}
            >
              <div className="highlight-head">
                <p
                  className="preset-h5-label"
                  style={{ flex: '1 0 0px', color: 'var(--token-ink)' }}
                >
                  {HERO_DATA.openHighlight.title}
                </p>
                <MinusIcon size={14} color="#8e8e93" />
              </div>

              <p className="preset-body-sm" style={{ color: 'var(--token-muted-slate)' }}>
                {HERO_DATA.openHighlight.subtitle}
              </p>

              <div className="highlight-learners">
                <div ref={sourceRowRef} className="highlight-avatars">
                  {HERO_DATA.openHighlight.examLogos.map((exam, idx) => (
                    <FlyingExamBadge
                      key={exam.name}
                      exam={exam}
                      index={idx}
                      progress={smoothFlight}
                      travel={travel}
                      prefersReduced={prefersReduced}
                    />
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Feature Cards */}
            {HERO_DATA.featureHighlights.map((item, idx) => (
              <motion.div
                key={item.title}
                className="highlight-stat-card"
                initial={prefersReduced ? false : { opacity: 0.001, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.78 + idx * 0.08, duration: 0.9, ease: LEROVA_EASE }}
              >
                <div className="highlight-stat-copy">
                  <p className="highlight-feature-title">{item.title}</p>
                  <p className="preset-body-sm" style={{ color: 'var(--token-muted-slate)' }}>
                    {item.subtitle}
                  </p>
                </div>
                <PlusIcon size={14} color="#8e8e93" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Trusted By Logo Ticker Panel */}
      <div className="trusted-by">
        <div className="trusted-by-copy">
          <h2 className="preset-h5-label">{TRUSTED_BY_DATA.title}</h2>
          <p className="preset-body-sm">{TRUSTED_BY_DATA.subtitle}</p>
        </div>

        <div ref={tickerMaskRef} className="logo-ticker-mask">
          <motion.div
            className="logo-ticker-track"
            animate={prefersReduced ? undefined : { x: ['0%', '-50%'] }}
            transition={{ duration: 44, ease: 'linear', repeat: Infinity }}
          >
            {[0, 1].map((dup) => (
              <div key={dup} className="logo-ticker-group" aria-hidden={dup === 1}>
                {TRUSTED_BY_DATA.logos.map((logo) => (
                  <div key={`${dup}-${logo.name}`} className="partner-logo">
                    <div className="partner-logo-glyph">
                      <img
                        src={logo.logoUrl}
                        alt=""
                        loading="eager"
                        decoding="sync"
                        draggable={false}
                        className="partner-logo-img"
                      />
                    </div>
                    <span
                      className="partner-logo-text"
                      style={{ fontWeight: logo.fontWeight }}
                    >
                      {logo.name}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};
