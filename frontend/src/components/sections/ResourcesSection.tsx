import React from 'react';
import { ArticleItem, RESOURCES_DATA } from '../../data/rankupData';
import { ArrowUpRightIcon } from '../ui/Icons';
import {
  Eyebrow,
  RollButton,
  ScrollRevealItem,
  TwoToneEditorialHeading,
} from '../ui/MotionPrimitives';

interface ResourcesSectionProps {
  onSelectArticle?: (article: ArticleItem) => void;
}

export const ResourcesSection: React.FC<ResourcesSectionProps> = ({ onSelectArticle }) => {
  return (
    <section id="resources" className="section-container resources-section">
      <div className="resources-header-row">
        <div className="resources-header-left">
          <ScrollRevealItem offsetY={12}>
            <Eyebrow label={RESOURCES_DATA.eyebrow} variant="light" />
          </ScrollRevealItem>
          <div className="resources-header-h2">
            <TwoToneEditorialHeading
              lead={RESOURCES_DATA.leadHeading}
              muted={RESOURCES_DATA.mutedHeading}
            />
          </div>
        </div>

        <ScrollRevealItem offsetY={16} delay={0.2}>
          <RollButton
            label={RESOURCES_DATA.ctaLabel}
            variant="outline"
            onClick={() => onSelectArticle?.(RESOURCES_DATA.articles[0])}
          />
        </ScrollRevealItem>
      </div>

      <div className="articles-grid">
        {RESOURCES_DATA.articles.map((article) => (
          <ScrollRevealItem key={article.id} offsetY={36}>
            <article
              className="article-card"
              onClick={() => onSelectArticle?.(article)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectArticle?.(article);
                }
              }}
            >
              <div className="article-thumb">
                <img src={article.image} alt={article.title} loading="lazy" />
                <span className="circle-badge article-arrow-pos">
                  <ArrowUpRightIcon size={14} color="currentColor" />
                </span>
              </div>

              <div className="article-text-wrapper">
                <div className="article-meta preset-eyebrow">
                  <span style={{ color: 'var(--token-ink)' }}>{article.category}</span>
                  <span style={{ color: 'var(--token-muted-light)' }}>·</span>
                  <span style={{ color: 'var(--token-muted-light)' }}>{article.readingTime}</span>
                </div>

                <h3 className="preset-h3-card">{article.title}</h3>
                <p className="preset-body-md article-excerpt">{article.excerpt}</p>

                <div className="article-action">
                  <span className="preset-button" style={{ color: 'var(--token-ink)' }}>
                    {article.action}
                  </span>
                  <span className="article-rule">
                    <span className="article-rule-fill" />
                  </span>
                </div>
              </div>
            </article>
          </ScrollRevealItem>
        ))}
      </div>
    </section>
  );
};
