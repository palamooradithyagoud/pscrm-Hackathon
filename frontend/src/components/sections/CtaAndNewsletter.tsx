import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CLOSING_CTA_DATA, NEWSLETTER_DATA } from '../../data/rankupData';
import { Glyph } from '../ui/Glyph';
import { ClipExpandReveal, Eyebrow, RollButton } from '../ui/MotionPrimitives';

const OrbitBackdrop: React.FC = () => {
  const prefersReduced = useReducedMotion();
  const rings = Array.from({ length: 5 }, (_, idx) => 190 + idx * 150);

  return (
    <div className="cta-orbit-layer">
      <svg
        viewBox="-700 -700 1400 1400"
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        height="100%"
        style={{ display: 'block' }}
        aria-hidden="true"
      >
        {rings.map((radius, idx) =>
          idx % 2 === 0 ? (
            <circle
              key={radius}
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.7)"
              strokeWidth={1.2}
              vectorEffect="non-scaling-stroke"
            />
          ) : (
            <motion.circle
              key={radius}
              r={radius}
              fill="none"
              stroke="#ffffff"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray="0.1 26"
              vectorEffect="non-scaling-stroke"
              style={{ transformOrigin: '0px 0px' }}
              animate={prefersReduced ? undefined : { rotate: idx % 4 === 1 ? 360 : -360 }}
              transition={{ duration: 90 + idx * 20, ease: 'linear', repeat: Infinity }}
            />
          ),
        )}
      </svg>
    </div>
  );
};

export const ClosingCtaSection: React.FC = () => {
  return (
    <section className="section-container cta-section">
      <ClipExpandReveal>
        <div className="cta-panel">
          <OrbitBackdrop />

          <div className="cta-ring-layer">
            <div className="cta-ring" />
          </div>

          <div className="cta-card">
            <Eyebrow label={CLOSING_CTA_DATA.eyebrow} variant="light" />
            <h2 className="cta-card-title">{CLOSING_CTA_DATA.title}</h2>
            <p className="preset-body-sm" style={{ color: 'var(--token-muted-slate)' }}>
              {CLOSING_CTA_DATA.text}
            </p>
            <div className="cta-action">
              <RollButton
                label={CLOSING_CTA_DATA.buttonLabel}
                variant="soft"
                href="#featured"
                fullWidth
              />
            </div>
          </div>
        </div>
      </ClipExpandReveal>
    </section>
  );
};

export const NewsletterSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setStatus('error');
      return;
    }
    setStatus('pending');
    window.setTimeout(() => {
      setStatus('success');
      setEmail('');
    }, 500);
  };

  const buttonLabel =
    status === 'pending'
      ? 'Sending…'
      : status === 'success'
        ? 'Thanks — submitted'
        : status === 'error'
          ? 'Something went wrong — try again'
          : NEWSLETTER_DATA.buttonLabel;

  return (
    <section id="newsletter" className="section-container newsletter-section">
      <div className="newsletter-panel">
        <div className="newsletter-sun">
          <Glyph
            shape="sun"
            color="rgba(23, 23, 23, 0.06)"
            weight={3}
            spin={60}
            hoverSpin
          />
        </div>

        <div className="newsletter-copy">
          <h2 className="preset-h2-section newsletter-title">{NEWSLETTER_DATA.title}</h2>
          <p className="preset-body-lg newsletter-desc">{NEWSLETTER_DATA.text}</p>
        </div>

        <div className="newsletter-signup">
          <form className="newsletter-form" onSubmit={handleSubmit} noValidate>
            <input
              type="email"
              required
              name="Email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder={NEWSLETTER_DATA.placeholder}
              className="newsletter-input"
              aria-label="Email address"
            />
            <button
              type="submit"
              className={`newsletter-submit-btn ${
                status !== 'idle' ? `newsletter-submit-btn--${status}` : ''
              }`}
              disabled={status === 'pending'}
            >
              <span className="lerova-btn-roll preset-button">
                <span className="lerova-btn-track">
                  <span className="lerova-btn-label">{buttonLabel}</span>
                  <span className="lerova-btn-label" aria-hidden="true">
                    {buttonLabel}
                  </span>
                </span>
              </span>
            </button>
          </form>

          <p className="preset-body-sm">{NEWSLETTER_DATA.disclaimer}</p>
        </div>
      </div>
    </section>
  );
};
