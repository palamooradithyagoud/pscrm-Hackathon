import React, { useMemo, useState } from 'react';
import { PracticeFiltersResponse } from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { computeDaysLeft, formatExamDate } from '../../utils/examCountdown';
import { EditSquareIcon } from './Icons';
import { YearScopeDropdown } from './YearScopeDropdown';

export interface PracticeAttemptRecord {
  is_correct: boolean;
  selected_answer: string;
  subject?: string;
  chapter?: string;
  year?: number | null;
}

export type HubSubjectTarget = 'Physics' | 'Chemistry' | 'Mathematics';

interface JeeMainHubOverviewProps {
  filters: PracticeFiltersResponse | null;
  attempts: Record<string, PracticeAttemptRecord>;
  examDate: string;
  onExamDateChange: (isoDate: string) => void;
  onOpenSubject: (subject: HubSubjectTarget, chapter?: string) => void;
  onOpenAllPyqs: () => void;
  onOpenAnalysis: () => void;
  errorMessage: string | null;
}

const SUBJECT_ROWS: Array<{
  key: HubSubjectTarget;
  shortLabel: string;
  barColor: string;
  trackColor: string;
}> = [
  { key: 'Mathematics', shortLabel: 'Math', barColor: '#2563eb', trackColor: '#dbeafe' },
  { key: 'Physics', shortLabel: 'Phy', barColor: '#f97316', trackColor: '#ffedd5' },
  { key: 'Chemistry', shortLabel: 'Chem', barColor: '#16a34a', trackColor: '#dcfce7' },
];

const ArcheryTargetTracker: React.FC = () => (
  <svg
    width="58"
    height="58"
    viewBox="0 0 60 60"
    fill="none"
    className="jm-archery-svg"
    aria-hidden="true"
  >
    <circle cx="27" cy="33" r="21" fill="#ffffff" stroke="#e6007e" strokeWidth="3.5" />
    <circle cx="27" cy="33" r="13.5" fill="#fdf2f8" stroke="#e6007e" strokeWidth="3" />
    <circle cx="27" cy="33" r="6" fill="#e6007e" />
    <path
      d="M27 33L49 11"
      stroke="#171717"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M44 10H50V16"
      stroke="#e6007e"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M40 14L44 10M46 20L50 16"
      stroke="#171717"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="27" cy="33" r="2.2" fill="#171717" />
  </svg>
);

export const JeeMainHubOverview: React.FC<JeeMainHubOverviewProps> = ({
  filters,
  attempts,
  examDate,
  onExamDateChange,
  onOpenSubject,
  onOpenAllPyqs,
  onOpenAnalysis,
  errorMessage,
}) => {
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>('all');

  const daysLeft = computeDaysLeft(examDate);
  const formattedDate = formatExamDate(examDate);

  const attemptEntries = useMemo(() => {
    const all = Object.values(attempts);
    if (selectedYearFilter === 'all') return all;
    const yr = Number(selectedYearFilter);
    return all.filter((item) => item.year === yr);
  }, [attempts, selectedYearFilter]);

  const subjectTotals = useMemo(() => {
    const map: Record<HubSubjectTarget, number> = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };
    if (!filters) return map;
    for (const s of filters.subjects) {
      if (s.subject === 'Physics' || s.subject === 'Chemistry' || s.subject === 'Mathematics') {
        map[s.subject] = s.count;
      }
    }
    return map;
  }, [filters]);

  const subjectSolved = useMemo(() => {
    const map: Record<HubSubjectTarget, number> = {
      Physics: 0,
      Chemistry: 0,
      Mathematics: 0,
    };
    for (const item of attemptEntries) {
      if (
        item.subject === 'Physics' ||
        item.subject === 'Chemistry' ||
        item.subject === 'Mathematics'
      ) {
        map[item.subject] += 1;
      }
    }
    return map;
  }, [attemptEntries]);

  const totalQuestions = filters?.total_questions ?? 0;
  const totalSolved = attemptEntries.length;
  const overallPct =
    totalQuestions > 0 ? ((totalSolved / totalQuestions) * 100).toFixed(2) : '0.00';

  const topChapters = useMemo(() => {
    if (!filters) return [];
    const flattened = filters.subjects.flatMap((s) =>
      s.chapters.map((c) => ({
        subject: s.subject as HubSubjectTarget,
        chapter: c.chapter,
        displayTitle: formatChapterTitle(c.chapter, c),
        count: c.count,
      })),
    );
    return flattened.sort((a, b) => b.count - a.count).slice(0, 6);
  }, [filters]);

  return (
    <div className="jm-hub-stack">
      {errorMessage && (
        <div className="jm-hub-alert">
          <strong>Database status:</strong> {errorMessage}
        </div>
      )}

      {/* Your Progress Card */}
      <section className="jm-hub-card" aria-label="Your Progress">
        <div className="jm-hub-card-head">
          <h2 className="jm-hub-card-title">Your Progress</h2>
          <YearScopeDropdown
            value={selectedYearFilter}
            options={[
              { value: 'all', label: 'All PYQ' },
              ...((filters?.years?.length ? filters.years : [2026, 2025, 2024]).map((yr) => ({
                value: String(yr),
                label: `${yr} PYQ`,
              }))),
            ]}
            onChange={setSelectedYearFilter}
            ariaLabel="Filter progress by year"
          />
        </div>

        <div className="jm-progress-body">
          <div className="jm-target-tracker" aria-label={`Overall ${overallPct} percent completed`}>
            <ArcheryTargetTracker />
            <span className="jm-overall-pct">{overallPct}%</span>
            <span className="jm-overall-label">Overall</span>
          </div>

          <div className="jm-subject-bars">
            {SUBJECT_ROWS.map(({ key, shortLabel, barColor, trackColor }) => {
              const total = subjectTotals[key];
              const solved = subjectSolved[key];
              const pct = total > 0 ? Math.min(100, Math.max(solved > 0 ? 4 : 0, (solved / total) * 100)) : 0;

              return (
                <button
                  key={key}
                  type="button"
                  className="jm-subject-bar-row"
                  onClick={() => onOpenSubject(key)}
                >
                  <span className="jm-subject-bar-name">{shortLabel}</span>
                  <span
                    className="jm-subject-bar-track"
                    style={{ backgroundColor: trackColor }}
                    aria-hidden="true"
                  >
                    <span
                      className="jm-subject-bar-fill"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </span>
                  <span className="jm-subject-bar-count">
                    {solved}/{total} PYQ
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="jm-hub-divider" />

        <button type="button" className="jm-hub-link-btn" onClick={onOpenAnalysis}>
          View Detailed Analysis →
        </button>
      </section>

      {/* JEE Main 2027 Countdown Card */}
      <section className="jm-hub-card jm-hub-countdown-card" aria-label="JEE Main 2027 Countdown">
        <div className="jm-hub-countdown-left">
          <div className="jm-hub-countdown-brand">
            <img src="/exam-logos/nta-gov.png" alt="NTA" className="jm-hub-nta-logo" />
            <span className="jm-hub-countdown-heading">JEE Main 2027</span>
          </div>

          <label className="jm-hub-date-picker">
            <span>{formattedDate}</span>
            <EditSquareIcon size={13} className="jm-hub-date-edit-icon" />
            <input
              type="date"
              value={examDate}
              onChange={(e) => {
                if (e.target.value) onExamDateChange(e.target.value);
              }}
              className="jm-hub-date-input"
              aria-label="Edit JEE Main target date"
            />
          </label>
        </div>

        <div className="jm-hub-days-badge">
          <span className="jm-hub-days-num">{daysLeft}</span>
          <span className="jm-hub-days-text">
            Days
            <br />
            Left
          </span>
        </div>
      </section>

      {/* RankUp PYQ Sprint Quick-Start Card */}
      <section className="jm-hub-section-block" aria-label="PYQ Quick Start">
        <h3 className="jm-hub-section-heading">Start PYQ Practice</h3>
        <button type="button" className="jm-hub-card jm-hub-sprint-card" onClick={onOpenAllPyqs}>
          <div className="jm-hub-sprint-thumb">
            <span className="jm-hub-sprint-badge">PYQ BANK</span>
            <span className="jm-hub-sprint-count">
              {totalQuestions > 0 ? totalQuestions.toLocaleString() : 'All'} Qs
            </span>
          </div>
          <div className="jm-hub-sprint-copy">
            <span className="jm-hub-sprint-title">
              Randomized JEE Main Practice ({filters?.years?.length ? `${Math.min(...filters.years)}–${Math.max(...filters.years)}` : '2024–2026'})
            </span>
            <span className="jm-hub-link-inline">Practice All PYQs →</span>
          </div>
        </button>
      </section>

      {/* High-Weightage Chapters from Live Supabase Question Bank */}
      <section className="jm-hub-section-block" aria-label="Top Chapters in PYQ Bank">
        <div className="jm-hub-section-row">
          <h3 className="jm-hub-section-heading">Top Chapters in PYQ Bank</h3>
          <span className="jm-hub-section-sub">Live Bank</span>
        </div>

        <div className="jm-hub-card jm-hub-chapters-card">
          {topChapters.length === 0 ? (
            <p className="jm-hub-muted-copy">
              {errorMessage ? 'Connect Supabase database to view chapters.' : 'Loading chapters…'}
            </p>
          ) : (
            topChapters.map((item) => (
              <button
                key={`${item.subject}-${item.chapter}`}
                type="button"
                className="jm-hub-chapter-row"
                onClick={() => onOpenSubject(item.subject, item.chapter)}
              >
                <div className="jm-hub-chapter-info">
                  <span className="jm-hub-chapter-name">{item.displayTitle}</span>
                  <span className="jm-hub-chapter-sub">
                    {item.subject} · {item.count} PYQs
                  </span>
                </div>
                <span className="jm-hub-chapter-cta">Practice →</span>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
