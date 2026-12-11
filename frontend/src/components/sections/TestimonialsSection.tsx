import React from 'react';
import { TESTIMONIAL_DATA } from '../../data/rankupData';
import { Glyph } from '../ui/Glyph';
import {
  BlurWords,
  ClipExpandReveal,
  Eyebrow,
  RollButton,
  ScrollRevealItem,
} from '../ui/MotionPrimitives';

export const TestimonialsSection: React.FC = () => {
  return (
    <section id="stories" className="section-container section-container--fog testimonials-section">
      <div className="section-centered-header">
        <ScrollRevealItem offsetY={12}>
          <Eyebrow label={TESTIMONIAL_DATA.eyebrow} variant="light" />
        </ScrollRevealItem>
        <div className="section-centered-title">
          <BlurWords
            text={TESTIMONIAL_DATA.heading}
            as="h2"
            className="preset-display-lg"
            trigger="inView"
            stagger={0.045}
            yOffset={22}
          />
        </div>
        <ScrollRevealItem offsetY={18} delay={0.12} className="testimonials-subtitle">
          <p className="preset-body-lg">{TESTIMONIAL_DATA.subtitle}</p>
        </ScrollRevealItem>
      </div>

      <div style={{ width: '100%' }}>
        <ClipExpandReveal>
          <div className="story-card">
            <div className="story-portrait">
              <img
                src={TESTIMONIAL_DATA.photoUrl}
                alt={TESTIMONIAL_DATA.author}
                loading="lazy"
              />
            </div>

            <div className="story-copy">
              <div className="story-glyph">
                <Glyph
                  shape="bloom"
                  color="rgb(255, 90, 43)"
                  weight={7}
                  spin={18}
                  hoverSpin
                />
              </div>

              <p className="preset-quote">{TESTIMONIAL_DATA.quote}</p>
              <p className="preset-body-lg">{TESTIMONIAL_DATA.body}</p>

              <div className="story-person-row">
                <div className="story-person-meta">
                  <h5 className="preset-h5-label">{TESTIMONIAL_DATA.author}</h5>
                  <p className="preset-body-sm">{TESTIMONIAL_DATA.role}</p>
                </div>

                <RollButton
                  label={TESTIMONIAL_DATA.ctaLabel}
                  variant="outline"
                  href="#resources"
                />
              </div>
            </div>
          </div>
        </ClipExpandReveal>
      </div>
    </section>
  );
};
