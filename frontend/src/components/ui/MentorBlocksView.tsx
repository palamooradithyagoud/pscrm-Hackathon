import { useState } from 'react';
import type { MentorBlock, MentorQuizBlock } from '../../api/aiApi';
import { playCorrectSound, playWrongSound, primeAudioFeedback } from '../../utils/soundFeedback';
import { MathText } from './MathText';
import { MentorVisualRenderer } from './MentorVisualRenderer';

const CATEGORY_LABEL: Record<string, string> = {
  concept: 'Concept',
  application: 'Application',
  common_mistake: 'Common Mistake',
};

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

function normalizeBlockLatex(latex: string): string {
  const trimmed = latex.trim();
  if (
    trimmed.startsWith('$$') ||
    trimmed.startsWith('\\[') ||
    (trimmed.startsWith('$') && trimmed.endsWith('$'))
  ) {
    return trimmed;
  }
  return `$$${trimmed}$$`;
}

function MentorQuizCard({ block }: { block: MentorQuizBlock }) {
  const [selectedByQ, setSelectedByQ] = useState<Record<string, number>>({});
  const [submittedByQ, setSubmittedByQ] = useState<Record<string, boolean>>({});

  const totalQuestions = block.questions.length;
  const submittedQuestions = block.questions.filter((q) => submittedByQ[q.id]);
  const allSubmitted = totalQuestions > 0 && submittedQuestions.length === totalQuestions;
  const score = submittedQuestions.reduce(
    (acc, q) => acc + (selectedByQ[q.id] === q.correct_index ? 1 : 0),
    0,
  );
  const missedQuestions = submittedQuestions.filter((q) => selectedByQ[q.id] !== q.correct_index);

  const handleSelect = (qId: string, optIdx: number) => {
    if (submittedByQ[qId]) return;
    setSelectedByQ((prev) => ({ ...prev, [qId]: optIdx }));
  };

  const handleSubmitQuestion = (qId: string, correctIdx: number) => {
    const picked = selectedByQ[qId];
    if (picked === undefined || submittedByQ[qId]) return;
    primeAudioFeedback();
    if (picked === correctIdx) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    setSubmittedByQ((prev) => ({ ...prev, [qId]: true }));
  };

  return (
    <div className="mv-block mv-quiz-card">
      <div className="mv-block-header">
        <span className="mv-badge mv-badge-accent">Mini Quiz</span>
        <span className="mv-quiz-progress">
          {submittedQuestions.length}/{totalQuestions} answered
        </span>
      </div>
      <h4 className="mv-title">{block.title}</h4>

      <div className="mv-quiz-list">
        {block.questions.map((q, qIdx) => {
          const picked = selectedByQ[q.id];
          const isSubmitted = Boolean(submittedByQ[q.id]);
          const isRight = isSubmitted && picked === q.correct_index;

          return (
            <div key={q.id} className="mv-quiz-item">
              <div className="mv-quiz-qhead">
                <span className="mv-quiz-tag">{CATEGORY_LABEL[q.category] || q.category}</span>
                <span className="mv-quiz-progress">Q{qIdx + 1}</span>
              </div>

              <div className="mv-quiz-prompt">
                <MathText text={q.prompt} />
              </div>

              <div className="mv-quiz-options">
                {q.options.map((optText, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isCorrectOpt = isSubmitted && optIdx === q.correct_index;
                  const isWrongPicked = isSubmitted && isPicked && optIdx !== q.correct_index;

                  let cls = 'mv-quiz-opt';
                  if (isCorrectOpt) cls += ' is-correct';
                  else if (isWrongPicked) cls += ' is-wrong';
                  else if (isPicked) cls += ' is-selected';

                  return (
                    <button
                      key={`${q.id}-${optIdx}`}
                      type="button"
                      className={cls}
                      disabled={isSubmitted}
                      onClick={() => handleSelect(q.id, optIdx)}
                    >
                      <span className="mv-quiz-opt-key">{OPTION_KEYS[optIdx]}</span>
                      <span>
                        <MathText text={optText} />
                      </span>
                    </button>
                  );
                })}
              </div>

              {!isSubmitted ? (
                <div className="mv-quiz-submit-row">
                  <button
                    type="button"
                    className="mv-quiz-submit-btn"
                    disabled={picked === undefined}
                    onClick={() => handleSubmitQuestion(q.id, q.correct_index)}
                  >
                    Submit Answer
                  </button>
                </div>
              ) : (
                <div className={`mv-quiz-feedback ${isRight ? 'is-right' : 'is-wrong'}`}>
                  <strong>
                    {isRight
                      ? 'Correct!'
                      : `Incorrect — Correct option is ${OPTION_KEYS[q.correct_index]}.`}
                  </strong>{' '}
                  <MathText text={q.explanation} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {allSubmitted && (
        <div className="mv-quiz-summary" role="status">
          <div className="mv-quiz-score">
            Final Score: {score} / {totalQuestions}
          </div>
          {missedQuestions.length === 0 ? (
            <div className="mv-prose" style={{ fontSize: 12.5 }}>
              Clean sweep! You got the concept, application, and common-mistake checks right.
            </div>
          ) : (
            <>
              <div className="mv-prose" style={{ fontSize: 12.5 }}>
                Quick review of what to revisit:
              </div>
              <ul className="mv-quiz-review">
                {missedQuestions.map((mq) => (
                  <li key={`rev-${mq.id}`}>
                    <strong>{CATEGORY_LABEL[mq.category] || mq.category}:</strong>{' '}
                    <MathText text={mq.explanation} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function MentorBlocksView({ blocks }: { blocks: MentorBlock[] }) {
  return (
    <div className="mv-stack">
      {blocks.map((block, idx) => {
        if (block.type === 'explanation') {
          return (
            <section key={`exp-${idx}`} className="mv-block">
              <div className="mv-block-header">
                <span className="mv-badge">Explanation</span>
              </div>
              <h4 className="mv-title">{block.title}</h4>
              <MathText text={block.content} className="mv-prose" />
            </section>
          );
        }

        if (block.type === 'equation') {
          return (
            <section key={`eq-${idx}`} className="mv-block mv-equation-card">
              <div className="mv-block-header">
                <span className="mv-badge">Key Equation</span>
              </div>
              <h4 className="mv-title">{block.label}</h4>
              <div className="mv-equation-math">
                <MathText text={normalizeBlockLatex(block.latex)} />
              </div>
              {block.symbols.length > 0 && (
                <div className="mv-symbols-grid">
                  {block.symbols.map((sym, sIdx) => (
                    <div key={`sym-${sIdx}`} className="mv-symbol-row">
                      <span className="mv-symbol-token">
                        <MathText text={sym.symbol.includes('$') ? sym.symbol : `$${sym.symbol}$`} />
                      </span>
                      <span>
                        {sym.meaning}
                        {sym.unit ? <span className="mv-symbol-unit"> ({sym.unit})</span> : null}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        }

        if (block.type === 'visual') {
          return <MentorVisualRenderer key={block.visual_id || `vis-${idx}`} block={block} />;
        }

        if (block.type === 'insight') {
          return (
            <section key={`ins-${idx}`} className="mv-block">
              <div className="mv-block-header">
                <span className="mv-badge mv-badge-accent">JEE Pattern & Strategy</span>
              </div>
              <h4 className="mv-title">{block.title}</h4>
              <div className="mv-insight-weightage">
                <MathText text={block.jee_weightage} />
              </div>
              <div className="mv-insight-trap">
                <strong>Common trap:</strong> <MathText text={block.common_trap} />
              </div>
              {block.key_takeaways.length > 0 && (
                <ul className="mv-insight-list">
                  {block.key_takeaways.map((item, tIdx) => (
                    <li key={`tk-${tIdx}`}>
                      <MathText text={item} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        }

        if (block.type === 'worked_example') {
          return (
            <section key={`ex-${idx}`} className="mv-block mv-example-card">
              <div className="mv-block-header">
                <span className="mv-badge mv-badge-accent">Worked Example</span>
              </div>
              <h4 className="mv-title">{block.title}</h4>
              <div className="mv-example-problem">
                <MathText text={block.problem} />
              </div>
              <ol className="mv-example-steps">
                {block.steps.map((step, stepIdx) => (
                  <li key={`step-${stepIdx}`}>
                    <MathText text={step} />
                  </li>
                ))}
              </ol>
              <div className="mv-example-answer">
                Answer: <MathText text={block.final_answer} />
              </div>
            </section>
          );
        }

        if (block.type === 'quiz') {
          return <MentorQuizCard key={`quiz-${idx}`} block={block} />;
        }

        return null;
      })}
    </div>
  );
}
