import React, { useState } from 'react';
import { CATEGORIES_DATA } from '../../data/rankupData';
import { Glyph } from '../ui/Glyph';
import {
  Eyebrow,
  ScrollRevealItem,
  TwoToneEditorialHeading,
} from '../ui/MotionPrimitives';

export const CategoriesSection: React.FC = () => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <section id="categories" className="section-container categories-section">
      <div className="categories-header">
        <ScrollRevealItem offsetY={12}>
          <Eyebrow label={CATEGORIES_DATA.eyebrow} variant="light" />
        </ScrollRevealItem>
        <div className="categories-header-h2">
          <TwoToneEditorialHeading
            lead={CATEGORIES_DATA.leadHeading}
            muted={CATEGORIES_DATA.mutedHeading}
          />
        </div>
      </div>

      <div className="grid-4">
        {CATEGORIES_DATA.items.map((item, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <ScrollRevealItem key={item.title} offsetY={40 * (idx + 1)}>
              <a
                href="#featured"
                className="category-tile"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <div className="category-glyph-box">
                  <Glyph
                    shape={item.variant}
                    color={isHovered ? '#ffffff' : '#171717'}
                    weight={6}
                    spin={isHovered ? 6 : 30}
                    hovered={isHovered}
                  />
                </div>
                <div style={{ height: 6 }} />
                <h3 className="preset-h5-label category-title">{item.title}</h3>
                <p className="preset-body-sm category-skills">{item.skills}</p>

                <div className="category-pill-action">
                  <span className="category-pill preset-button">
                    {CATEGORIES_DATA.pillLabel}
                  </span>
                </div>
              </a>
            </ScrollRevealItem>
          );
        })}
      </div>
    </section>
  );
};
