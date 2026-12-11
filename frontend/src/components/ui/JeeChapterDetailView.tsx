import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChapterNode,
  ChapterSummaryResponse,
  getChapterSummary,
} from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { HubSubjectTarget, PracticeAttemptRecord } from './JeeMainHubOverview';

export interface ChapterPracticeLaunchFilter {
  topic?: string;
  year?: string;
  questionType?: string;
  attemptStatus?: string;
  order?: string;
}

interface JeeChapterDetailViewProps {
  subject: HubSubjectTarget;
  chapter: string;
  chapterNode: ChapterNode | undefined;
  attempts: Record<string, PracticeAttemptRecord>;
  onBackToChapters: () => void;
  onStartPractice: (filter: ChapterPracticeLaunchFilter) => void;
}

export const JeeChapterDetailView: React.FC<JeeChapterDetailViewProps> = ({
  subject,
  chapter,
  chapterNode,
  attempts,
  onBackToChapters,
  onStartPractice,
}) => {
  const [summary, setSummary] = useState<ChapterSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [yearScope, setYearScope] = useState<'all' | '2026' | '2025' | '2024'>('all');
  const [topicsExpanded, setTopicsExpanded] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);
  const [trendMode, setTrendMode] = useState<'counts' | 'shift_avg'>('counts');
  const topicsRef = useRef<HTMLDivElement | null>(null);
  const expandTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (expandTimerRef.current !== null) {
        window.clearTimeout(expandTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setTopicsExpanded(false);
    setAllExpanded(false);
    getChapterSummary(subject, chapter)
      .then((res) => {
        if (!cancelled) {
          setSummary(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSummary(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [subject, chapter]);

  const displayTitle = formatChapterTitle(chapter, chapterNode);
  const yearCounts = summary?.year_counts ?? chapterNode?.year_counts ?? {};
  const yearAvgs = summary?.year_avg_per_shift ?? chapterNode?.year_avg_per_shift ?? {};
  const topics = summary?.topics ?? chapterNode?.topics ?? [];
  const totalCount = summary?.total_questions ?? chapterNode?.count ?? 0;

  const avg2026 = Number(yearAvgs['2026'] ?? 0);
  const avg2025 = Number(yearAvgs['2025'] ?? 0);
  const shiftTrend: 'up' | 'down' | 'flat' =
    avg2026 > avg2025 ? 'up' : avg2026 < avg2025 ? 'down' : 'flat';

  const y2026Count = Number(yearCounts['2026'] ?? 0);
  const y2025Count = Number(yearCounts['2025'] ?? 0);
  const y2024Count = Number(yearCounts['2024'] ?? 0);
  const mcqCount = summary?.mcq_count ?? 0;
  const numericalCount = summary?.numerical_count ?? 0;

  const scopedAttempts = useMemo(() => {
    return Object.values(attempts).filter((item) => {
      if (item.subject !== subject || item.chapter !== chapter) return false;
      if (yearScope !== 'all' && String(item.year ?? '') !== yearScope) return false;
      return true;
    });
  }, [attempts, chapter, subject, yearScope]);

  const totalForScope =
    yearScope === 'all' ? totalCount : Number(yearCounts[yearScope] ?? 0);
  const solvedCount = scopedAttempts.length;
  const correctCount = scopedAttempts.filter((a) => a.is_correct).length;
  const accuracyPct =
    solvedCount > 0 ? ((correctCount / solvedCount) * 100).toFixed(solvedCount >= 10 ? 1 : 0) : '0';

  const trendPoints = useMemo(() => {
    const raw = summary?.trends ?? [];
    if (raw.length > 0) return raw;
    return [2024, 2025, 2026].map((yr) => ({
      year: yr,
      shifts: 0,
      total: Number(yearCounts[String(yr)] ?? 0),
      mcq: 0,
      numerical: 0,
      avg_per_shift: Number(yearAvgs[String(yr)] ?? 0),
    }));
  }, [summary, yearAvgs, yearCounts]);

  const chartGeometry = useMemo(() => {
    const w = 320;
    const h = 165;
    const padL = 34;
    const padR = 22;
    const padT = 16;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const maxRaw =
      trendMode === 'counts'
        ? Math.max(5, ...trendPoints.map((p) => p.total))
        : Math.max(1.5, ...trendPoints.map((p) => p.avg_per_shift));
    const step = trendMode === 'counts' ? Math.max(5, Math.ceil(maxRaw / 4)) : Math.max(0.5, Number((maxRaw / 4).toFixed(1)));
    const yMax = step * 4;

    const xAt = (idx: number) =>
      trendPoints.length <= 1 ? padL + plotW / 2 : padL + (idx / (trendPoints.length - 1)) * plotW;
    const yAt = (val: number) => padT + plotH - (val / yMax) * plotH;

    const toLine = (vals: number[]) =>
      vals.map((val, idx) => `${xAt(idx).toFixed(1)},${yAt(val).toFixed(1)}`).join(' ');

    const yTicks = [0, step, step * 2, step * 3, yMax].map((val) => ({
      val: trendMode === 'counts' ? String(Math.round(val)) : val.toFixed(1),
      y: yAt(val),
    }));

    return {
      w,
      h,
      padL,
      padR,
      padT,
      padB,
      yTicks,
      xAt,
      yAt,
      overallLine: toLine(trendPoints.map((p) => p.total)),
      mcqLine: toLine(trendPoints.map((p) => p.mcq)),
      numericalLine: toLine(trendPoints.map((p) => p.numerical)),
      avgLine: toLine(trendPoints.map((p) => p.avg_per_shift)),
    };
  }, [trendMode, trendPoints]);

  const handleAllPyqsClick = () => {
    if (allExpanded) return;
    setAllExpanded(true);
    expandTimerRef.current = window.setTimeout(() => {
      onStartPractice({ order: 'year_desc' });
    }, 340);
  };

  const handleOpenTopics = () => {
    setTopicsExpanded((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => {
          topicsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 40);
      }
      return next;
    });
  };

  return (
    <div className="jm-cd-page">
      {/* Chapter Sticky Header */}
      <header className="jm-hub-header">
        <div className="jm-cd-header-inner">
          <div className="jm-hub-top-row">
            <button
              type="button"
              className="jm-hub-back-circle"
              onClick={onBackToChapters}
              aria-label={`Back to ${subject} chapters`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M19 12H5M11 6L5 12L11 18"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div className="jm-cd-title-block">
            <h1>{displayTitle}</h1>
            <p className="jm-cd-subtitle">
              <span>JEE Main</span>
              <span aria-hidden="true">»</span>
              <span>
                2026: {avg2026.toFixed(1)} Qs/shift
                {shiftTrend !== 'flat' && (
                  <span className={`jm-ch-trend jm-ch-trend--${shiftTrend}`}>
                    {shiftTrend === 'up' ? ' ↑' : ' ↓'}
                  </span>
                )}
              </span>
              <span aria-hidden="true">•</span>
              <span>2025: {avg2025.toFixed(1)} Qs/shift</span>
            </p>
          </div>
        </div>
      </header>

      <main className="jm-hub-main">
        <div className="jm-hub-stack">
          {/* Your Progress Section */}
          <section className="jm-hub-card" aria-label="Chapter Progress">
            <div className="jm-hub-card-head">
              <h2 className="jm-hub-card-title">Your Progress</h2>
              <select
                className="jm-hub-filter-select"
                value={yearScope}
                onChange={(e) => setYearScope(e.target.value as 'all' | '2026' | '2025' | '2024')}
                aria-label="Filter progress by year"
              >
                <option value="all">All PYQ</option>
                <option value="2026">2026 PYQ</option>
                <option value="2025">2025 PYQ</option>
                <option value="2024">2024 PYQ</option>
              </select>
            </div>

            <div className="jm-cd-kpis">
              <div className="jm-cd-kpi">
                <span className="jm-cd-kpi-icon jm-cd-kpi-icon--blue" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
                    <path d="M9.6 9.5A2.4 2.4 0 1 1 13.5 11.4C12.5 12 12 12.6 12 13.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    <circle cx="12" cy="16.8" r="1" fill="currentColor" />
                  </svg>
                </span>
                <div>
                  <div className="jm-cd-kpi-val">
                    {solvedCount}/{totalForScope}
                  </div>
                  <div className="jm-cd-kpi-lbl">PYQ Solved</div>
                </div>
              </div>

              <div className="jm-cd-kpi">
                <span className="jm-cd-kpi-icon jm-cd-kpi-icon--green" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
                    <path d="M8.5 12.4L10.9 14.8L15.6 9.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <div>
                  <div className="jm-cd-kpi-val">
                    {correctCount}/{solvedCount}
                  </div>
                  <div className="jm-cd-kpi-lbl">Correct Qs</div>
                </div>
              </div>

              <div className="jm-cd-kpi">
                <span className="jm-cd-kpi-icon jm-cd-kpi-icon--magenta" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
                    <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1.7" />
                    <circle cx="12" cy="12" r="1.8" fill="currentColor" />
                  </svg>
                </span>
                <div>
                  <div className="jm-cd-kpi-val">{accuracyPct}%</div>
                  <div className="jm-cd-kpi-lbl">Accuracy</div>
                </div>
              </div>
            </div>
          </section>

          {/* Primary Action Card: All Previous Year Qs */}
          <button
            type="button"
            className={`jm-hub-card jm-cd-all-card ${allExpanded ? 'jm-cd-all-card--expanded' : ''}`}
            onClick={handleAllPyqsClick}
          >
            <div className="jm-cd-all-copy">
              <div className="jm-cd-all-title">All Previous Year Qs →</div>
              <div className="jm-cd-card-sub">{totalCount} PYQs</div>
            </div>
            <span className="jm-cd-history-circle" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 12A8 8 0 1 0 6.3 6.3L4 8.5M4 4V8.5H8.5M12 7.5V12L15 14"
                  stroke="#3f3f46"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </button>

          {/* 2-Column Split Row: Topic-Wise PYQs + Most Relevant */}
          <div className="jm-cd-two-col">
            <button
              type="button"
              className={`jm-hub-card jm-cd-split-card ${topicsExpanded ? 'jm-cd-split-card--open' : ''}`}
              onClick={handleOpenTopics}
            >
              <span className="jm-cd-split-icon jm-cd-split-icon--green" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M9 6H20M9 12H20M9 18H20M4.5 6H5M4.5 12H5M4.5 18H5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                </svg>
              </span>
              <span className="jm-cd-split-title">Topic-Wise PYQs →</span>
              <span className="jm-cd-card-sub">{topics.length} Topics</span>
            </button>

            <button
              type="button"
              className="jm-hub-card jm-cd-split-card jm-cd-split-card--recommended"
              onClick={() => onStartPractice({ order: 'year_desc' })}
            >
              <div className="jm-cd-rec-top">
                <span className="jm-cd-split-icon jm-cd-split-icon--amber" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M7 5H17V10A5 5 0 0 1 7 10V5ZM7 7H4.5A2 2 0 0 0 6.5 10.5M17 7H19.5A2 2 0 0 1 17.5 10.5M12 15V19M8.5 19H15.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="jm-cd-rec-badge">Recommended</span>
              </div>
              <span className="jm-cd-split-title">Most Relevant (2025–26)</span>
              <span className="jm-cd-card-sub">{y2026Count + y2025Count} Qs</span>
            </button>
          </div>

          {/* Inline Expandable Topic-Wise Selector */}
          {topicsExpanded && (
            <div ref={topicsRef} className="jm-hub-card jm-cd-topics-drawer">
              <div className="jm-hub-card-head">
                <h3 className="jm-hub-card-title">Select Topic</h3>
                <span className="jm-hub-section-sub">{topics.length} topics</span>
              </div>
              <div className="jm-cd-topic-list">
                {topics.map((t) => (
                  <button
                    key={t.topic}
                    type="button"
                    className="jm-hub-chapter-row"
                    onClick={() => onStartPractice({ topic: t.topic, order: 'year_desc' })}
                  >
                    <span className="jm-hub-chapter-name">{t.topic}</span>
                    <span className="jm-hub-chapter-cta">{t.count} Qs →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Special Question Buckets */}
          <section className="jm-hub-section-block" aria-label="Special Question Buckets">
            <h3 className="jm-hub-section-heading">Special Question Buckets</h3>

            <div className="jm-cd-buckets-grid">
              <button
                type="button"
                className="jm-cd-bucket-card"
                onClick={() => onStartPractice({ year: '2026', order: 'year_desc' })}
                disabled={y2026Count === 0}
              >
                <span className="jm-cd-bucket-icon jm-cd-split-icon--green" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path d="M5 8H19M15 5L19 8L15 11M5 16H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="jm-cd-bucket-title">2026 Latest</span>
                <span className="jm-cd-card-sub">{loading && !summary ? '…' : `${y2026Count} Qs`}</span>
              </button>

              <button
                type="button"
                className="jm-cd-bucket-card"
                onClick={() => onStartPractice({ year: '2025', order: 'year_desc' })}
                disabled={y2025Count === 0}
              >
                <span className="jm-cd-bucket-icon jm-cd-split-icon--blue" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path d="M12 18V6M8 10L12 6L16 10M6 19H18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="jm-cd-bucket-title">2025 Shift Qs</span>
                <span className="jm-cd-card-sub">{loading && !summary ? '…' : `${y2025Count} Qs`}</span>
              </button>

              <button
                type="button"
                className="jm-cd-bucket-card"
                onClick={() => onStartPractice({ year: '2024', order: 'year_desc' })}
                disabled={y2024Count === 0}
              >
                <span className="jm-cd-bucket-icon jm-cd-split-icon--coral" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path d="M5 17H13M5 12H16M5 7H19M17 14L20 17L17 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="jm-cd-bucket-title">2024 Shift Qs</span>
                <span className="jm-cd-card-sub">{loading && !summary ? '…' : `${y2024Count} Qs`}</span>
              </button>

              <button
                type="button"
                className="jm-cd-bucket-card"
                onClick={() => onStartPractice({ questionType: 'MCQ', order: 'year_desc' })}
              >
                <span className="jm-cd-bucket-icon jm-cd-split-icon--blue" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path d="M12 4L14.4 9.2L20 10L15.9 13.8L17 19.4L12 16.6L7 19.4L8.1 13.8L4 10L9.6 9.2L12 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  </svg>
                </span>
                <span className="jm-cd-bucket-title">Single Choice</span>
                <span className="jm-cd-card-sub">{loading && !summary ? '…' : `${mcqCount} Qs`}</span>
              </button>

              <button
                type="button"
                className="jm-cd-bucket-card jm-cd-bucket-card--numerical"
                onClick={() => onStartPractice({ questionType: 'NUMERICAL', order: 'year_desc' })}
                disabled={summary !== null && numericalCount === 0}
              >
                <span className="jm-cd-bucket-icon jm-cd-split-icon--amber" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                    <path d="M5 8H11M5 16H11M8 13V19M14 8H19M14 14L19 19M19 14L14 19" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="jm-cd-bucket-title">Top Numerical</span>
                <span className="jm-cd-card-sub">{loading && !summary ? '…' : `${numericalCount} Qs`}</span>
              </button>
            </div>
          </section>

          {/* PYQ Trends Chart */}
          <section className="jm-hub-card jm-cd-trends-card" aria-label="PYQ Trends">
            <h3 className="jm-hub-section-heading">PYQ Trends</h3>
            <p className="jm-cd-trends-sub">
              Year-wise trend of overall, MCQ, and numerical questions asked from this chapter
            </p>

            <div className="jm-cd-trend-pills">
              <button
                type="button"
                className={`jm-cd-trend-pill ${trendMode === 'counts' ? 'jm-cd-trend-pill--active' : ''}`}
                onClick={() => setTrendMode('counts')}
              >
                Last 3 Years
              </button>
              <button
                type="button"
                className={`jm-cd-trend-pill ${trendMode === 'shift_avg' ? 'jm-cd-trend-pill--active' : ''}`}
                onClick={() => setTrendMode('shift_avg')}
              >
                Per Shift Avg
              </button>
            </div>

            <div className="jm-cd-legend">
              {trendMode === 'counts' ? (
                <>
                  <span className="jm-cd-legend-item">
                    Overall <i style={{ backgroundColor: '#2563eb' }} />
                  </span>
                  <span className="jm-cd-legend-item">
                    MCQ <i style={{ backgroundColor: '#16a34a' }} />
                  </span>
                  <span className="jm-cd-legend-item">
                    Numerical <i style={{ backgroundColor: '#d97706' }} />
                  </span>
                </>
              ) : (
                <span className="jm-cd-legend-item">
                  Avg Questions / Shift <i style={{ backgroundColor: '#e6007e' }} />
                </span>
              )}
            </div>

            <div className="jm-cd-chart-wrap">
              <svg
                viewBox={`0 0 ${chartGeometry.w} ${chartGeometry.h}`}
                className="jm-cd-chart-svg"
                role="img"
                aria-label={`${displayTitle} PYQ Trends chart`}
              >
                {chartGeometry.yTicks.map((t, i) => (
                  <g key={i}>
                    <line
                      x1={chartGeometry.padL}
                      y1={t.y}
                      x2={chartGeometry.w - chartGeometry.padR}
                      y2={t.y}
                      stroke="#e4e4e7"
                      strokeDasharray={i === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={chartGeometry.padL - 6}
                      y={t.y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill="#71717a"
                    >
                      {t.val}
                    </text>
                  </g>
                ))}

                {trendPoints.map((pt, idx) => {
                  const x = chartGeometry.xAt(idx);
                  return (
                    <g key={pt.year}>
                      <line
                        x1={x}
                        y1={chartGeometry.padT}
                        x2={x}
                        y2={chartGeometry.h - chartGeometry.padB}
                        stroke="#f1f1f4"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={x}
                        y={chartGeometry.h - 17}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fill="#171717"
                      >
                        {pt.year}
                      </text>
                      <text
                        x={x}
                        y={chartGeometry.h - 5}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#71717a"
                      >
                        ({pt.shifts} shifts)
                      </text>
                    </g>
                  );
                })}

                {trendMode === 'counts' ? (
                  <>
                    <polyline
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chartGeometry.overallLine}
                    />
                    <polyline
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chartGeometry.mcqLine}
                    />
                    <polyline
                      fill="none"
                      stroke="#d97706"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chartGeometry.numericalLine}
                    />
                    {trendPoints.map((pt, idx) => (
                      <circle
                        key={`o-${pt.year}`}
                        cx={chartGeometry.xAt(idx)}
                        cy={chartGeometry.yAt(pt.total)}
                        r="3.5"
                        fill="#2563eb"
                      />
                    ))}
                  </>
                ) : (
                  <>
                    <polyline
                      fill="none"
                      stroke="#e6007e"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chartGeometry.avgLine}
                    />
                    {trendPoints.map((pt, idx) => (
                      <circle
                        key={`a-${pt.year}`}
                        cx={chartGeometry.xAt(idx)}
                        cy={chartGeometry.yAt(pt.avg_per_shift)}
                        r="4"
                        fill="#e6007e"
                      />
                    ))}
                  </>
                )}
              </svg>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
