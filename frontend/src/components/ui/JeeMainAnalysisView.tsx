import React from 'react';
import { PracticeFiltersResponse } from '../../api/practiceApi';
import { HubSubjectTarget, PracticeAttemptRecord } from './JeeMainHubOverview';

interface JeeMainAnalysisViewProps {
  filters: PracticeFiltersResponse | null;
  attempts: Record<string, PracticeAttemptRecord>;
  onOpenSubject: (subject: HubSubjectTarget) => void;
  onPracticeUnattempted: () => void;
}

const SUBJECTS: Array<{ key: HubSubjectTarget; accent: string; softBg: string }> = [
  { key: 'Mathematics', accent: '#2563eb', softBg: '#eff6ff' },
  { key: 'Physics', accent: '#f97316', softBg: '#fff7ed' },
  { key: 'Chemistry', accent: '#16a34a', softBg: '#f0fdf4' },
];

export const JeeMainAnalysisView: React.FC<JeeMainAnalysisViewProps> = ({
  filters,
  attempts,
  onOpenSubject,
  onPracticeUnattempted,
}) => {
  const entries = Object.values(attempts);
  const solvedCount = entries.length;
  const correctCount = entries.filter((a) => a.is_correct).length;
  const accuracyPct = solvedCount > 0 ? Math.round((correctCount / solvedCount) * 100) : 0;
  const totalQuestions = filters?.total_questions ?? 0;
  const remaining = Math.max(0, totalQuestions - solvedCount);

  return (
    <div className="jm-hub-stack">
      <section className="jm-hub-card">
        <div className="jm-hub-card-head">
          <h2 className="jm-hub-card-title">Detailed Practice Analysis</h2>
          <button type="button" className="jm-hub-link-inline" onClick={onPracticeUnattempted}>
            Practice Unattempted →
          </button>
        </div>

        <div className="jm-analysis-kpis">
          <div className="jm-analysis-kpi">
            <span className="jm-analysis-kpi-val">{solvedCount}</span>
            <span className="jm-analysis-kpi-lbl">Attempted</span>
          </div>
          <div className="jm-analysis-kpi">
            <span className="jm-analysis-kpi-val">{correctCount}</span>
            <span className="jm-analysis-kpi-lbl">Correct</span>
          </div>
          <div className="jm-analysis-kpi">
            <span className="jm-analysis-kpi-val">{accuracyPct}%</span>
            <span className="jm-analysis-kpi-lbl">Accuracy</span>
          </div>
          <div className="jm-analysis-kpi">
            <span className="jm-analysis-kpi-val">{remaining.toLocaleString()}</span>
            <span className="jm-analysis-kpi-lbl">Remaining</span>
          </div>
        </div>
      </section>

      <section className="jm-hub-section-block">
        <h3 className="jm-hub-section-heading">Subject Breakdown</h3>
        <div className="jm-hub-card jm-hub-chapters-card">
          {SUBJECTS.map(({ key, accent, softBg }) => {
            const total = filters?.subjects.find((s) => s.subject === key)?.count ?? 0;
            const subAttempts = entries.filter((a) => a.subject === key);
            const subCorrect = subAttempts.filter((a) => a.is_correct).length;
            const subAcc =
              subAttempts.length > 0 ? Math.round((subCorrect / subAttempts.length) * 100) : 0;

            return (
              <button
                key={key}
                type="button"
                className="jm-hub-chapter-row"
                onClick={() => onOpenSubject(key)}
              >
                <div className="jm-hub-chapter-info">
                  <span className="jm-hub-chapter-name">{key}</span>
                  <span className="jm-hub-chapter-sub">
                    {subAttempts.length}/{total} attempted · {subAcc}% accuracy
                  </span>
                </div>
                <span
                  className="jm-analysis-subject-pill"
                  style={{ color: accent, backgroundColor: softBg }}
                >
                  Open →
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
