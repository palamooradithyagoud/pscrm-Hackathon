import React from 'react';
import { WHY_LEROVA_DATA } from '../../data/rankupData';
import { Art } from '../ui/Art';
import { ArrowUpRightIcon } from '../ui/Icons';
import {
  RollButton,
  ScrollRevealItem,
  TwoToneEditorialHeading,
} from '../ui/MotionPrimitives';

export const WhySection: React.FC = () => {
  return (
    <section id="why" className="section-container why-section">
      <div className="editorial-split">
        <div className="editorial-label-col">
          <p className="preset-body-sm editorial-label-text" style={{ color: 'var(--token-muted-slate)' }}>
            {WHY_LEROVA_DATA.sectionLabel}
          </p>
        </div>

        <div className="editorial-content-col">
          <TwoToneEditorialHeading
            lead={WHY_LEROVA_DATA.leadHeading}
            muted={WHY_LEROVA_DATA.mutedHeading}
          />
          <ScrollRevealItem offsetY={16} delay={0.2}>
            <RollButton label={WHY_LEROVA_DATA.ctaLabel} variant="outline" href="#categories" />
          </ScrollRevealItem>
        </div>
      </div>

      <div className="grid-4">
        {WHY_LEROVA_DATA.features.map((item, idx) => (
          <ScrollRevealItem key={item.tag} offsetY={40 * (idx + 1)}>
            <div className="feature-card">
              <div className="feature-card-top">
                <span className="preset-tag">{item.tag}</span>
                <span className="circle-badge">
                  <ArrowUpRightIcon size={14} color="#171717" />
                </span>
              </div>

              <div className="feature-card-canvas">
                <div className="feature-card-art">
                  <Art kind={item.variant} />
                </div>
              </div>

              <div className="feature-card-copy">
                <h3 className="preset-h3-card">{item.title}</h3>
                <p className="preset-body-md">{item.text}</p>
              </div>
            </div>
          </ScrollRevealItem>
        ))}
      </div>
    </section>
  );
};
