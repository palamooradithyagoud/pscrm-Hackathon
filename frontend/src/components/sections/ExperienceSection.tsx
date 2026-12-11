import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { EXPERIENCE_DATA } from '../../data/rankupData';
import { Art } from '../ui/Art';
import { ArrowUpRightIcon, PlayIcon } from '../ui/Icons';
import {
  Chip,
  Counter,
  RollButton,
  ScrollRevealItem,
  TwoToneEditorialHeading,
} from '../ui/MotionPrimitives';

const SCROLL_SPRING = { stiffness: 90, damping: 24, mass: 0.7 };

export const ExperienceSection: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: stageProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });
  const smoothStage = useSpring(stageProgress, SCROLL_SPRING);

  const { scrollYProgress: wordmarkEnter } = useScroll({
    target: stageRef,
    offset: ['start 1', 'start 0.5'],
  });
  const smoothWordmark = useSpring(wordmarkEnter, SCROLL_SPRING);

  const wordmarkScale = useTransform(smoothWordmark, [0, 1], [0.93, 1]);
  const wordmarkY = useTransform(smoothWordmark, [0, 1], [70, 0]);
  const lessonX = useTransform(smoothStage, [0, 1], [90, -90]);
  const progressY = useTransform(smoothStage, [0, 1], [70, -70]);
  const capScale = useTransform(smoothStage, [0, 0.5, 1], [0.78, 1, 1.06]);
  const capRotate = useTransform(smoothStage, [0, 1], [-7, 5]);

  const { scrollYProgress: barScroll } = useScroll({
    target: progressBarRef,
    offset: ['start 1', 'start 0.6'],
  });
  const barScaleX = useSpring(barScroll, SCROLL_SPRING);

  return (
    <section id="experience" className="section-container experience-section">
      <p className="preset-body-sm" style={{ color: 'var(--token-muted-slate)' }}>
        {EXPERIENCE_DATA.sectionLabel}
      </p>

      <div ref={stageRef} className="experience-stage">
        {/* Giant Editorial Wordmark */}
        <motion.div
          className="experience-wordmark-layer"
          style={prefersReduced ? undefined : { scale: wordmarkScale, y: wordmarkY }}
        >
          <div className="experience-wordmark">{EXPERIENCE_DATA.wordmark}</div>
        </motion.div>

        {/* Lesson Photo Card */}
        <div className="experience-object-layer">
          <motion.div
            className="lesson-card-float"
            style={prefersReduced ? { rotate: -5 } : { x: lessonX, rotate: -5 }}
          >
            <img src={EXPERIENCE_DATA.lessonPhotoUrl} alt={EXPERIENCE_DATA.lessonBadge} />
            <div className="lesson-play-pill">
              <span className="lesson-play-circle">
                <PlayIcon size={11} color="#ffffff" />
              </span>
              <span className="preset-tag" style={{ color: 'var(--token-ink)' }}>
                {EXPERIENCE_DATA.lessonBadge}
              </span>
            </div>
          </motion.div>
        </div>

        {/* Floating Progress Card */}
        <motion.div
          className="progress-card-float"
          style={prefersReduced ? undefined : { y: progressY }}
        >
          <div className="progress-card-head">
            <span className="preset-tag">{EXPERIENCE_DATA.progressTag}</span>
            <span className="circle-badge">
              <ArrowUpRightIcon size={14} color="#171717" />
            </span>
          </div>

          <p className="preset-h5-label">{EXPERIENCE_DATA.progressCourse}</p>

          <div ref={progressBarRef} className="progress-track">
            <motion.div
              className="progress-fill"
              style={prefersReduced ? undefined : { scaleX: barScaleX }}
            />
          </div>

          <div className="progress-bottom">
            <Counter
              value={EXPERIENCE_DATA.progressValue}
              suffix="%"
              duration={1.8}
              className="progress-pct"
            />
            <RollButton label={EXPERIENCE_DATA.continueLabel} variant="outline" href="#featured" />
          </div>
        </motion.div>

        {/* Floating Animated Cap Illustration */}
        <motion.div
          className="experience-cap-float"
          style={prefersReduced ? undefined : { scale: capScale, rotate: capRotate }}
        >
          <Art kind="cap" />
        </motion.div>
      </div>

      {/* Benefits Chips */}
      <div className="benefits-row">
        {EXPERIENCE_DATA.benefits.map((benefit) => (
          <Chip key={benefit} label={benefit} variant="fog" />
        ))}
      </div>

      {/* Editorial Copy */}
      <div className="experience-copy">
        <TwoToneEditorialHeading
          lead={EXPERIENCE_DATA.leadHeading}
          muted={EXPERIENCE_DATA.mutedHeading}
        />
        <ScrollRevealItem offsetY={16} delay={0.2}>
          <RollButton label={EXPERIENCE_DATA.ctaLabel} variant="dark" href="#featured" />
        </ScrollRevealItem>
      </div>
    </section>
  );
};
