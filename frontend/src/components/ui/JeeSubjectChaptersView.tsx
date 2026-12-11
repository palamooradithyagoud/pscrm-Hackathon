import React, { useEffect, useMemo, useRef } from 'react';
import { SubjectNode } from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { ChapterIcon } from './ChapterIcon';
import { HubSubjectTarget, PracticeAttemptRecord } from './JeeMainHubOverview';

interface JeeSubjectChaptersViewProps {
  subject: HubSubjectTarget;
  subjectData: SubjectNode | undefined;
  attempts: Record<string, PracticeAttemptRecord>;
  onSelectChapter: (rawChapter: string) => void;
  errorMessage: string | null;
}

const SUBJECT_ICON_COLORS: Record<HubSubjectTarget, string> = {
  Mathematics: '#2563eb',
  Physics: '#f97316',
  Chemistry: '#16a34a',
};

export const JeeSubjectChaptersView: React.FC<JeeSubjectChaptersViewProps> = ({
  subject,
  subjectData,
  attempts,
  onSelectChapter,
  errorMessage,
}) => {
  const listRef = useRef<HTMLElement | null>(null);

  const solvedByChapter = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of Object.values(attempts)) {
      if (item.subject === subject && item.chapter) {
        counts[item.chapter] = (counts[item.chapter] || 0) + 1;
      }
    }
    return counts;
  }, [attempts, subject]);

  const chapters = useMemo(() => {
    const rawList = subjectData?.chapters ?? [];
    return rawList
      .map((node) => {
        const avg2026 = Number(node.year_avg_per_shift?.['2026'] ?? 0);
        const avg2025 = Number(node.year_avg_per_shift?.['2025'] ?? 0);
        const trend: 'up' | 'down' | 'flat' =
          avg2026 > avg2025 ? 'up' : avg2026 < avg2025 ? 'down' : 'flat';
        return {
          ...node,
          displayTitle: formatChapterTitle(node.chapter, node),
          solvedCount: solvedByChapter[node.chapter] ?? 0,
          avg2026,
          avg2025,
          trend,
        };
      })
      .sort(
        (a, b) =>
          b.avg2026 + b.avg2025 - (a.avg2026 + a.avg2025) ||
          b.count - a.count ||
          a.displayTitle.localeCompare(b.displayTitle),
      );
  }, [solvedByChapter, subjectData]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;

    const rows = Array.from(container.querySelectorAll<HTMLElement>('.jm-ch-row'));
    if (rows.length === 0) return;

    rows.forEach((row) => row.classList.remove('jm-ch-row--visible'));

    if (typeof IntersectionObserver === 'undefined') {
      rows.forEach((row) => row.classList.add('jm-ch-row--visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('jm-ch-row--visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -12px 0px' },
    );

    rows.forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [subject, chapters.length]);

  const iconColor = SUBJECT_ICON_COLORS[subject];

  return (
    <div className="jm-ch-shell">
      {errorMessage && (
        <div className="jm-hub-alert jm-ch-alert">
          <strong>Database status:</strong> {errorMessage}
        </div>
      )}

      <section ref={listRef} className="jm-ch-list" aria-label={`${subject} Chapters`}>
        {chapters.length === 0 ? (
          <p className="jm-ch-empty">
            {subjectData ? 'No chapters available.' : 'Loading chapters…'}
          </p>
        ) : (
          chapters.map((item, idx) => (
            <button
              key={item.chapter}
              type="button"
              className="jm-ch-row"
              style={{ '--ch-delay': `${idx < 10 ? idx * 24 : 0}ms` } as React.CSSProperties}
              onClick={() => onSelectChapter(item.chapter)}
            >
              <span className="jm-ch-icon" aria-hidden="true">
                <ChapterIcon
                  title={item.displayTitle}
                  subject={subject}
                  color={iconColor}
                  size={20}
                />
              </span>

              <div className="jm-ch-copy">
                <span className="jm-ch-name">{item.displayTitle}</span>
                <span className="jm-ch-meta">
                  <span>
                    2026: {item.avg2026.toFixed(1)} Qs/shift
                    {item.trend !== 'flat' && (
                      <span className={`jm-ch-trend jm-ch-trend--${item.trend}`}>
                        {item.trend === 'up' ? ' ↑' : ' ↓'}
                      </span>
                    )}
                  </span>
                  <span className="jm-ch-pipe" aria-hidden="true">
                    |
                  </span>
                  <span>2025: {item.avg2025.toFixed(1)} Qs/shift</span>
                </span>
              </div>

              <span className="jm-ch-progress">
                {item.solvedCount}/{item.count} Qs
              </span>
            </button>
          ))
        )}
      </section>
    </div>
  );
};
