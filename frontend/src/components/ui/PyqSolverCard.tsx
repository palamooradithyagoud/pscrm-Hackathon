import React, { useEffect, useState } from 'react';
import {
  CheckAnswerResponse,
  FailureTag,
  QuestionItem,
} from '../../api/practiceApi';
import { formatChapterTitle } from '../../utils/chapterDisplay';
import { toYouTubeEmbedUrl } from '../../utils/youtube';
import { PracticeAttemptRecord } from './JeeMainHubOverview';
import { MathText } from './MathText';

const FAILURE_TAGS: FailureTag[] = [
  'Concept Gap',
  'Formula Forgot',
  'Calculation / Silly Mistake',
  'Time Trap',
];

interface PyqSolverCardProps {
  question: QuestionItem;
  displayIndex: number;
  attempt: PracticeAttemptRecord | undefined;
  checkResult: CheckAnswerResponse | undefined;
  inDoubt: boolean;
  selectedMcqValue: string | undefined;
  numInputValue: string;
  selectedTag: FailureTag;
  onSelectMcq: (questionId: string, optionKey: string) => void;
  onChangeNumInput: (questionId: string, value: string) => void;
  onSelectTag: (questionId: string, tag: FailureTag) => void;
  onSubmit: (question: QuestionItem) => void;
  onAddDoubt: (questionId: string) => void;
}

/**
 * Interactive PYQ card supporting MCQ/numerical answer checking and Doubt Queue tagging.
 */
export const PyqSolverCard: React.FC<PyqSolverCardProps> = ({
  question: q,
  displayIndex,
  attempt: att,
  checkResult: res,
  inDoubt,
  selectedMcqValue,
  numInputValue,
  selectedTag,
  onSelectMcq,
  onChangeNumInput,
  onSelectTag,
  onSubmit,
  onAddDoubt,
}) => {
  const [showVideo, setShowVideo] = useState(false);

  useEffect(() => {
    setShowVideo(false);
  }, [q.id]);

  const activeVideoUrl = res?.video_solution_url || q.video_solution_url || null;
  const ytEmbedUrl = activeVideoUrl ? toYouTubeEmbedUrl(activeVideoUrl) : null;

  const opts =
    q.question_type === 'MCQ'
      ? q.options_json && Object.keys(q.options_json).length > 0
        ? Object.entries(q.options_json)
        : [
            ['A', 'Option A (see image)'],
            ['B', 'Option B (see image)'],
            ['C', 'Option C (see image)'],
            ['D', 'Option D (see image)'],
          ]
      : [];

  return (
    <article className="jm-card">
      <div className="jm-card-meta">
        <div className="jm-badges">
          <span className="jm-badge">#{displayIndex}</span>
          {att ? (
            <span
              className={`jm-badge ${att.is_correct ? 'jm-badge--correct' : 'jm-badge--wrong'}`}
            >
              {att.is_correct ? 'Attempted • Correct' : 'Attempted • Incorrect'}
            </span>
          ) : (
            <span className="jm-badge">Unattempted</span>
          )}
          <span className="jm-badge jm-badge--subject">{q.subject}</span>
          <span className="jm-badge">
            {formatChapterTitle(q.chapter)} › {q.topic}
          </span>
        </div>
        <div className="jm-badges">
          <span className="jm-badge jm-badge--warn">{q.difficulty}</span>
          <span className="jm-badge jm-badge--type">{q.question_type}</span>
          {q.year && <span className="jm-badge">{q.year}</span>}
        </div>
      </div>

      <MathText text={q.content_latex} className="jm-question-body" />

      {q.image_url && (
        <img src={q.image_url} alt="Question diagram" className="jm-question-img" />
      )}

      {q.question_type === 'MCQ' ? (
        <div className="jm-options-grid">
          {opts.map(([key, val]) => (
            <button
              key={key}
              type="button"
              className={`jm-opt-btn ${selectedMcqValue === key ? 'jm-opt-btn--selected' : ''}`}
              onClick={() => onSelectMcq(q.id, key)}
            >
              <span className="jm-opt-key">{key}.</span>
              <MathText text={val} />
            </button>
          ))}
        </div>
      ) : (
        <div className="jm-num-row">
          <input
            type="text"
            className="jm-num-input"
            placeholder="Enter numerical answer"
            value={numInputValue}
            onChange={(e) => onChangeNumInput(q.id, e.target.value)}
          />
        </div>
      )}

      <div className="jm-actions-row">
        <button
          type="button"
          className="jm-submit-btn"
          disabled={q.question_type === 'MCQ' ? !selectedMcqValue : !numInputValue.trim()}
          onClick={() => onSubmit(q)}
        >
          Submit Answer
        </button>

        <div className="jm-doubt-controls">
          <select
            className="jm-tag-select"
            value={selectedTag}
            onChange={(e) => onSelectTag(q.id, e.target.value as FailureTag)}
          >
            {FAILURE_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`jm-doubt-btn ${inDoubt ? 'jm-doubt-btn--added' : ''}`}
            onClick={() => onAddDoubt(q.id)}
          >
            {inDoubt ? 'In Doubt Queue ✓' : '+ Add to Doubt Queue'}
          </button>
        </div>
      </div>

      {res && (
        <div
          className={`jm-result-box ${res.is_correct ? 'jm-result-box--correct' : 'jm-result-box--wrong'}`}
        >
          <div className="jm-sol-result-head">
            <strong>
              {res.is_correct
                ? `Correct! — Answer: ${res.correct_answer} (${res.marks_awarded > 0 ? `+${res.marks_awarded}` : res.marks_awarded} marks)`
                : 'Wrong answer — try again'}
            </strong>
            {activeVideoUrl && (
              <button
                type="button"
                className="jm-sol-ai-sol-btn"
                onClick={() => setShowVideo((prev) => !prev)}
              >
                {showVideo ? 'Hide Video Solution' : 'View Video Solution'}
              </button>
            )}
          </div>
          {res.is_correct && res.solution_latex && (
            <MathText text={res.solution_latex} className="jm-solution" />
          )}
          {showVideo && activeVideoUrl && (
            <div className="jm-sol-video-frame jm-card-video-frame">
              {ytEmbedUrl ? (
                <iframe
                  src={ytEmbedUrl}
                  title={`Question ${displayIndex} Video Solution`}
                  className="jm-sol-yt-iframe"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={activeVideoUrl}
                  controls
                  playsInline
                  className="jm-sol-native-video"
                />
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
};
