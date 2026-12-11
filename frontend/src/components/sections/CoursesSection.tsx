import React, { useState } from 'react';
import { CourseItem, FEATURED_COURSES_DATA } from '../../data/rankupData';
import { ClockIcon, StackIcon, StarIcon } from '../ui/Icons';
import {
  BlurWords,
  Chip,
  Eyebrow,
  RollButton,
  ScrollRevealItem,
} from '../ui/MotionPrimitives';

interface CoursesSectionProps {
  onSelectCourse?: (course: CourseItem) => void;
}

export const CoursesSection: React.FC<CoursesSectionProps> = ({ onSelectCourse }) => {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section id="featured" className="section-container featured-section">
      <div className="section-centered-header">
        <ScrollRevealItem offsetY={12}>
          <Eyebrow label={FEATURED_COURSES_DATA.eyebrow} variant="light" />
        </ScrollRevealItem>
        <div className="section-centered-title">
          <BlurWords
            text={FEATURED_COURSES_DATA.heading}
            as="h2"
            className="preset-display-lg"
            trigger="inView"
            stagger={0.045}
            yOffset={22}
          />
        </div>
        <ScrollRevealItem offsetY={18} delay={0.12} className="section-centered-subtitle">
          <p className="preset-body-lg">{FEATURED_COURSES_DATA.subtitle}</p>
        </ScrollRevealItem>
      </div>

      {/* Smooth Continuous Course Track (pauses on hover, exact 34px/s feel) */}
      <div
        className="course-track-wrapper"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          className="course-track-scroller"
          style={{
            animation: 'lerova-marquee 65s linear infinite',
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
        >
          {[0, 1].map((dup) => (
            <div key={dup} className="course-track-group" aria-hidden={dup === 1}>
              {FEATURED_COURSES_DATA.courses.map((course) => (
                <article
                  key={`${dup}-${course.id}`}
                  className="course-card"
                  onClick={() => onSelectCourse?.(course)}
                  role="button"
                  tabIndex={dup === 0 ? 0 : -1}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCourse?.(course);
                    }
                  }}
                >
                  <img
                    src={course.image}
                    alt={course.title}
                    className="course-card-photo"
                    loading="lazy"
                  />
                  <div className="course-card-shade" />

                  <div className="course-card-content">
                    <div className="course-card-mark">
                      <span className="course-card-mark-dot" />
                    </div>

                    <div className="course-card-heading">
                      <div className="course-card-title-row">
                        <h3 className="preset-h3-large course-card-title">{course.title}</h3>
                        <div className="course-card-rating">
                          <StarIcon size={15} color="#f5b93a" />
                          <span className="preset-button" style={{ color: '#f5b93a' }}>
                            {course.rating}
                          </span>
                        </div>
                      </div>

                      <div className="course-card-meta preset-body-md">
                        <span style={{ color: 'var(--token-white-56)' }}>{course.category}</span>
                        <span style={{ color: 'var(--token-white-56)' }}>·</span>
                        <span style={{ color: 'var(--token-white-56)' }}>{course.price}</span>
                      </div>
                    </div>

                    <p className="preset-body-md course-card-desc">{course.description}</p>

                    <div className="course-card-footer-row">
                      <Chip label={course.badge} variant="white" />
                      <div className="course-card-stat">
                        <StackIcon size={16} color="#ffffff" />
                        <span className="preset-body-sm" style={{ color: 'var(--token-white-82)' }}>
                          {course.lessons}
                        </span>
                      </div>
                      <div className="course-card-stat">
                        <ClockIcon size={16} color="#ffffff" />
                        <span className="preset-body-sm" style={{ color: 'var(--token-white-82)' }}>
                          {course.duration}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>

      <ScrollRevealItem offsetY={16} className="featured-footer">
        <RollButton
          label={FEATURED_COURSES_DATA.ctaLabel}
          variant="dark"
          onClick={() => onSelectCourse?.(FEATURED_COURSES_DATA.courses[0])}
        />
      </ScrollRevealItem>

      <style>{`
        @keyframes lerova-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
};
