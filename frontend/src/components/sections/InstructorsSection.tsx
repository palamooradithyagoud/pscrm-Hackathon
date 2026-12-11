import React, { useState } from 'react';
import { INSTRUCTORS_DATA } from '../../data/rankupData';
import { ArrowUpRightIcon } from '../ui/Icons';
import {
  RollButton,
  ScrollRevealItem,
  TwoToneEditorialHeading,
} from '../ui/MotionPrimitives';

export const InstructorsSection: React.FC = () => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <section id="instructors" className="section-container instructors-section">
      <div className="editorial-split">
        <div className="editorial-label-col">
          <p className="preset-body-sm editorial-label-text" style={{ color: 'var(--token-muted-slate)' }}>
            {INSTRUCTORS_DATA.sectionLabel}
          </p>
        </div>

        <div className="editorial-content-col">
          <TwoToneEditorialHeading
            lead={INSTRUCTORS_DATA.leadHeading}
            muted={INSTRUCTORS_DATA.mutedHeading}
          />
          <ScrollRevealItem offsetY={16} delay={0.2}>
            <RollButton label={INSTRUCTORS_DATA.ctaLabel} variant="outline" href="#instructors" />
          </ScrollRevealItem>
        </div>
      </div>

      <div className="grid-4">
        {INSTRUCTORS_DATA.instructors.map((inst) => {
          const isHovered = hoveredId === inst.id;
          return (
            <ScrollRevealItem key={inst.id} offsetY={40}>
              <article
                className="instructor-card"
                onMouseEnter={() => setHoveredId(inst.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <div className="instructor-top">
                  <span className="preset-tag">{inst.tag}</span>
                  <span
                    className="circle-badge"
                    style={{
                      backgroundColor: isHovered ? 'var(--token-ink)' : 'var(--token-surface-white)',
                      color: isHovered ? 'var(--token-surface-white)' : 'var(--token-ink)',
                    }}
                  >
                    <ArrowUpRightIcon size={14} color="currentColor" />
                  </span>
                </div>

                <div className="instructor-portrait">
                  <img src={inst.photo} alt={inst.name} loading="lazy" />
                </div>

                <div className="instructor-copy">
                  <h3 className="preset-h3-card">{inst.name}</h3>
                  <p className="preset-body-sm">{inst.role}</p>
                </div>
              </article>
            </ScrollRevealItem>
          );
        })}
      </div>
    </section>
  );
};
