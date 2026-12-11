import React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { HERO_DATA, TRUSTED_BY_DATA } from '../../data/rankupData';
import { MinusIcon, PlusIcon } from '../ui/Icons';
import {
  BlurCharacters,
  BlurWords,
  Chip,
  Counter,
  Eyebrow,
  LEROVA_EASE,
  RollButton,
} from '../ui/MotionPrimitives';

export const HeroSection: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const { scrollY } = useScroll();
  const photoY = useTransform(scrollY, [0, 900], [0, 80]);
  const photoScale = useTransform(scrollY, [0, 900], [1.02, 1.12]);
  const headlineY = useTransform(scrollY, [0, 700], [0, -70]);
  const headlineOpacity = useTransform(scrollY, [160, 680], [1, 0]);

  return (
    <section id="top" className="section-container hero-section">
      {/* Main Hero Panel */}
      <div className="hero-panel">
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
            {/* Highlight 01 Open Card */}
            <motion.div
              className="highlight-card-open"
              initial={prefersReduced ? false : { opacity: 0.001, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.9, ease: LEROVA_EASE }}
            >
              <div className="highlight-head">
                <span className="highlight-badge">{HERO_DATA.openHighlight.badge}</span>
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
                <div className="highlight-avatars">
                  {HERO_DATA.openHighlight.avatars.map((src, idx) => (
                    <div key={idx} className="highlight-avatar">
                      <img src={src} alt="" />
                    </div>
                  ))}
                </div>
                <Chip label={HERO_DATA.openHighlight.chipLabel} variant="fog" />
              </div>
            </motion.div>

            {/* Highlights 02, 03, 04 Stat Cards */}
            {HERO_DATA.statHighlights.map((stat, idx) => (
              <motion.div
                key={stat.badge}
                className="highlight-stat-card"
                initial={prefersReduced ? false : { opacity: 0.001, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.78 + idx * 0.08, duration: 0.9, ease: LEROVA_EASE }}
              >
                <span className="highlight-badge">{stat.badge}</span>
                <div className="highlight-stat-copy">
                  <Counter
                    value={stat.value}
                    suffix={stat.suffix}
                    duration={1.8}
                    className="highlight-counter"
                  />
                  <p className="preset-body-sm" style={{ color: 'var(--token-muted-slate)' }}>
                    {stat.label}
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

        <div className="logo-ticker-mask">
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
