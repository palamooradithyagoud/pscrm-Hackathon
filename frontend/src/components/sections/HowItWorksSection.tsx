import React, { useState } from 'react';
import { HOW_IT_WORKS_DATA } from '../../data/rankupData';
import { CheckIcon, LightningIcon, TrophyIcon } from '../ui/Icons';
import {
  AnimatedRule,
  BlurWords,
  ScrollRevealItem,
} from '../ui/MotionPrimitives';

export const HowItWorksSection: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState(0);
  const [activeLessonIdx, setActiveLessonIdx] = useState(1);
  const currentLessons =
    HOW_IT_WORKS_DATA.step2.lessonsBySubject[selectedPath] ??
    HOW_IT_WORKS_DATA.step2.lessonsBySubject[0];

  return (
    <section id="how-it-works" className="section-container section-container--fog how-section">
      <div className="how-column">
        <AnimatedRule />

        <div className="how-title">
          <BlurWords
            text={HOW_IT_WORKS_DATA.heading}
            as="h2"
            className="preset-h2-section"
            trigger="inView"
            stagger={0.045}
            yOffset={22}
          />
        </div>

        <div className="steps-grid">
          {/* Step 01 */}
          <ScrollRevealItem offsetY={40}>
            <div className="step-col">
              <div className="step-canvas step-canvas--1">
                <div className="step1-mock-card">
                  <p
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 500,
                      letterSpacing: '-0.01em',
                      lineHeight: '1.3em',
                      color: 'var(--token-ink)',
                    }}
                  >
                    {HOW_IT_WORKS_DATA.step1.mockTitle}
                  </p>

                  {HOW_IT_WORKS_DATA.step1.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setSelectedPath(idx);
                        setActiveLessonIdx(1);
                      }}
                      className={`step1-option ${selectedPath === idx ? 'step1-option--active' : ''}`}
                    >
                      <span className="step1-dot" />
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 400,
                          letterSpacing: '-0.01em',
                          lineHeight: '1.3em',
                          color: 'var(--token-ink)',
                        }}
                      >
                        {opt}
                      </span>
                    </button>
                  ))}

                  <a href="#featured" className="step1-mock-btn">
                    {HOW_IT_WORKS_DATA.step1.mockCta}
                  </a>
                </div>
              </div>

              <div className="step-copy">
                <p className="preset-tag">{HOW_IT_WORKS_DATA.step1.tag}</p>
                <h3 className="preset-h3-card">{HOW_IT_WORKS_DATA.step1.title}</h3>
                <p className="preset-body-md step-desc">{HOW_IT_WORKS_DATA.step1.text}</p>
              </div>
            </div>
          </ScrollRevealItem>

          {/* Step 02 */}
          <ScrollRevealItem offsetY={80}>
            <div className="step-col">
              <div className="step-canvas step-canvas--2">
                <div className="step2-lessons">
                  {currentLessons.map((lesson, idx) => {
                    const isActive = activeLessonIdx === idx;
                    return (
                      <button
                        key={lesson.title}
                        type="button"
                        onClick={() => setActiveLessonIdx(idx)}
                        className={`step2-lesson ${isActive ? 'step2-lesson--active' : ''}`}
                      >
                        <div className="step2-icon">
                          <LightningIcon size={13} color="#ffffff" />
                        </div>

                        <div style={{ flex: '1 0 0px', display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left' }}>
                          <p
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 500,
                              letterSpacing: '-0.01em',
                              lineHeight: '1.3em',
                              color: 'var(--token-ink)',
                            }}
                          >
                            {lesson.title}
                          </p>
                          <p
                            style={{
                              fontSize: '10px',
                              fontWeight: 400,
                              letterSpacing: '-0.01em',
                              lineHeight: '1.3em',
                              color: 'var(--token-muted-light)',
                            }}
                          >
                            {lesson.meta}
                          </p>
                        </div>

                        <span
                          style={{
                            fontSize: '17px',
                            fontWeight: 500,
                            letterSpacing: '-0.03em',
                            color: isActive ? 'var(--token-ink)' : 'var(--token-muted-slate)',
                          }}
                        >
                          {lesson.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="step-copy">
                <p className="preset-tag">{HOW_IT_WORKS_DATA.step2.tag}</p>
                <h3 className="preset-h3-card">{HOW_IT_WORKS_DATA.step2.title}</h3>
                <p className="preset-body-md step-desc">{HOW_IT_WORKS_DATA.step2.text}</p>
              </div>
            </div>
          </ScrollRevealItem>

          {/* Step 03 */}
          <ScrollRevealItem offsetY={120}>
            <div className="step-col">
              <div className="step-canvas step-canvas--3">
                <div className="step3-mock-card">
                  <div className="step3-head">
                    <span
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 500,
                        letterSpacing: '-0.01em',
                        lineHeight: '1.3em',
                        color: 'var(--token-ink)',
                      }}
                    >
                      {HOW_IT_WORKS_DATA.step3.mockTitle}
                    </span>
                    <span className="step3-check">
                      <CheckIcon size={8} color="#ffffff" strokeWidth={3} />
                    </span>
                  </div>

                  <div className="step3-photo">
                    <img
                      src={HOW_IT_WORKS_DATA.step3.photoUrl}
                      alt={HOW_IT_WORKS_DATA.step3.mockTitle}
                    />
                  </div>

                  <div className="step3-status">
                    <span className="step3-trophy">
                      <TrophyIcon size={11} color="#ffffff" />
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <p
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 500,
                          letterSpacing: '-0.01em',
                          lineHeight: '1.3em',
                          color: 'var(--token-ink)',
                        }}
                      >
                        {HOW_IT_WORKS_DATA.step3.statusTitle}
                      </p>
                      <p
                        style={{
                          fontSize: '10px',
                          fontWeight: 400,
                          letterSpacing: '-0.01em',
                          lineHeight: '1.3em',
                          color: 'var(--token-muted-light)',
                        }}
                      >
                        {HOW_IT_WORKS_DATA.step3.statusSub}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="step-copy">
                <p className="preset-tag">{HOW_IT_WORKS_DATA.step3.tag}</p>
                <h3 className="preset-h3-card">{HOW_IT_WORKS_DATA.step3.title}</h3>
                <p className="preset-body-md step-desc">{HOW_IT_WORKS_DATA.step3.text}</p>
              </div>
            </div>
          </ScrollRevealItem>
        </div>

        <AnimatedRule />

        <div className="how-quote">
          <BlurWords
            text={HOW_IT_WORKS_DATA.closingQuote}
            as="p"
            className="preset-h3-large"
            trigger="inView"
            stagger={0.045}
            yOffset={22}
          />
        </div>
      </div>
    </section>
  );
};
