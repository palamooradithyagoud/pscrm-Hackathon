import React, { useMemo, useState } from 'react';
import {
  ChapterNode,
  ClassLevel,
  ROADMAPS_BY_SUBJECT,
  RoadmapSubject,
  TopicNode,
} from '../data/roadmapsData';
import '../styles/roadmaps.css';

interface RoadmapsPageProps {
  onBack?: () => void;
}

const SUBJECTS: RoadmapSubject[] = ['Mathematics', 'Physics', 'Chemistry'];

function chunkRows<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    rows.push(items.slice(i, i + size));
  }
  return rows;
}

export const RoadmapsPage: React.FC<RoadmapsPageProps> = ({ onBack }) => {
  const [selectedSubject, setSelectedSubject] = useState<RoadmapSubject | null>(null);
  const [classLevel, setClassLevel] = useState<ClassLevel>('11th');
  const [openTopicView, setOpenTopicView] = useState<boolean>(false);
  const [infoNote, setInfoNote] = useState<string>('');

  const currentRoadmap = selectedSubject ? ROADMAPS_BY_SUBJECT[selectedSubject] : null;
  const activeChapters = useMemo(() => {
    if (!currentRoadmap) return [];
    return classLevel === '11th' ? currentRoadmap.chapters11 : currentRoadmap.chapters12;
  }, [currentRoadmap, classLevel]);

  const activeTopicList = useMemo(() => {
    if (!currentRoadmap) return [];
    return classLevel === '11th'
      ? currentRoadmap.firstChapterTopics
      : currentRoadmap.firstChapterTopics12;
  }, [currentRoadmap, classLevel]);

  const activeFirstChapterTitle = useMemo(() => {
    if (!currentRoadmap) return 'Chapter 1';
    return (
      (classLevel === '11th'
        ? currentRoadmap.chapters11[0]?.title
        : currentRoadmap.chapters12[0]?.title) || 'Chapter 1'
    );
  }, [currentRoadmap, classLevel]);

  const chapterRows = useMemo(() => chunkRows(activeChapters, 3), [activeChapters]);
  const topicRows = useMemo(
    () => chunkRows<TopicNode>(activeTopicList, 2),
    [activeTopicList],
  );

  const handleSelectSubject = (subj: RoadmapSubject) => {
    setSelectedSubject(subj);
    setClassLevel('11th'); // Always open 11th chapter roadmap by default
    setOpenTopicView(false);
    setInfoNote('');
  };

  const handleChapterClick = (ch: ChapterNode) => {
    if (ch.hasDetailedTopics) {
      setInfoNote('');
      setOpenTopicView(true);
      return;
    }
    setInfoNote(
      `Topic & Subtopic Roadmap is scoped to Class ${classLevel} Chapter 1 (${activeFirstChapterTitle}). Select "${activeFirstChapterTitle}" in ${classLevel} Class to view its Topic & Subtopic map.`,
    );
  };

  const handleHeaderBack = () => {
    if (openTopicView) {
      setOpenTopicView(false);
      return;
    }
    if (selectedSubject) {
      setSelectedSubject(null);
      setInfoNote('');
      return;
    }
    onBack?.();
  };

  return (
    <div className="rm-viewport">
      <header className="rm-header">
        <div className="rm-header-inner">
          <div className="rm-header-left">
            {(onBack || selectedSubject) && (
              <button type="button" className="rm-btn-pill" onClick={handleHeaderBack}>
                ← Back
              </button>
            )}
            <div className="rm-title">
              <h1>Roadmaps</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Stage 1: Subject Selection */}
      {!selectedSubject && (
        <main className="rm-container">
          <div className="rm-subject-grid">
            {SUBJECTS.map((subj) => {
              const rm = ROADMAPS_BY_SUBJECT[subj];
              return (
                <button
                  key={subj}
                  type="button"
                  className="rm-subject-card"
                  onClick={() => handleSelectSubject(subj)}
                >
                  <span className="rm-subject-chip">
                    {rm.chapters11.length + rm.chapters12.length} Chapters
                  </span>
                  <h2>{subj}</h2>
                  <span className="rm-subject-cta">Open {subj} Roadmap →</span>
                </button>
              );
            })}
          </div>
        </main>
      )}

      {/* Stage 2: 11th / 12th Chapter Roadmap (roadmap.sh Image 1 style) */}
      {selectedSubject && currentRoadmap && !openTopicView && (
        <main className="rm-container">
          <div className="rm-topbar">
            {/* Top-left 11th / 12th selector */}
            <div className="rm-class-switch" role="tablist" aria-label="Class Year">
              <button
                type="button"
                role="tab"
                aria-selected={classLevel === '11th'}
                className={`rm-class-btn ${classLevel === '11th' ? 'rm-class-btn--active' : ''}`}
                onClick={() => {
                  setClassLevel('11th');
                  setInfoNote('');
                }}
              >
                11th Class
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={classLevel === '12th'}
                className={`rm-class-btn ${classLevel === '12th' ? 'rm-class-btn--active' : ''}`}
                onClick={() => {
                  setClassLevel('12th');
                  setInfoNote('');
                }}
              >
                12th Class
              </button>
            </div>

            <div className="rm-legend">
              <span className="rm-legend-item">
                <span className="rm-swatch-yellow" /> High-Priority Chapter
              </span>
              <span className="rm-legend-item">
                <span className="rm-swatch-white" /> Standard Chapter
              </span>
              <span className="rm-legend-item">
                <span className="rm-swatch-dark" /> Milestone Checkpoint
              </span>
            </div>
          </div>

          {infoNote && (
            <div
              style={{
                marginBottom: '18px',
                padding: '12px 16px',
                borderRadius: '12px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e3a8a',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              {infoNote}
            </div>
          )}

          <section className="rm-canvas">
            {/* Centered heading + stepped blue connector into Chapter 1 */}
            <div className="rm-entry-stem">
              <div className="rm-entry-title-wrap">
                <h2>
                  {selectedSubject} ({classLevel} Class)
                </h2>
              </div>
              <div className="rm-entry-connector" aria-hidden="true">
                <span className="rm-entry-top" />
                <span className="rm-entry-horiz" />
                <span className="rm-entry-drop" />
              </div>
            </div>

            <div className="rm-track">
              {chapterRows.map((row, rIdx) => {
                const isReversed = rIdx % 2 === 1;
                const hasNextRow = rIdx < chapterRows.length - 1;
                const lastInFlow = row[row.length - 1];

                // Place nodes in 3 slots: even rows fill cols 0,1,2 (L->R); odd rows fill cols 2,1,0 (R->L)
                const slots: Array<ChapterNode | null> = [null, null, null];
                row.forEach((ch, i) => {
                  const col = isReversed ? 2 - i : i;
                  slots[col] = ch;
                });

                // Calculate exact horizontal blue rail span between occupied slots
                const occupiedCols = slots
                  .map((s, idx) => (s ? idx : -1))
                  .filter((idx) => idx !== -1);
                const minCol = Math.min(...occupiedCols);
                const maxCol = Math.max(...occupiedCols);
                const railLeftPct = minCol * 33.3333 + 16.6667;
                const railRightPct = (2 - maxCol) * 33.3333 + 16.6667;

                return (
                  <div key={rIdx}>
                    <div className="rm-serpentine-row">
                      {occupiedCols.length > 1 && (
                        <>
                          <div
                            className="rm-row-rail"
                            style={{ left: `${railLeftPct}%`, right: `${railRightPct}%` }}
                          />
                          {slots[0] && slots[1] && (
                            <span
                              className={`rm-flow-arrow ${
                                isReversed ? 'rm-flow-arrow--left' : 'rm-flow-arrow--right'
                              }`}
                              style={{ left: '33.3333%' }}
                              aria-hidden="true"
                            />
                          )}
                          {slots[1] && slots[2] && (
                            <span
                              className={`rm-flow-arrow ${
                                isReversed ? 'rm-flow-arrow--left' : 'rm-flow-arrow--right'
                              }`}
                              style={{ left: '66.6667%' }}
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}
                      {slots.map((ch, colIdx) => (
                        <div key={colIdx} className="rm-node-cell">
                          {ch && (
                            <button
                              type="button"
                              className={`rm-chapter-node ${
                                ch.priority === 'standard'
                                  ? 'rm-chapter-node--standard'
                                  : 'rm-chapter-node--high'
                              } ${ch.hasDetailedTopics ? 'rm-chapter-node--featured' : ''}`}
                              onClick={() => handleChapterClick(ch)}
                            >
                              <span className="rm-node-num">{ch.order}</span>
                              <span className="rm-node-title">{ch.title}</span>
                              {ch.hasDetailedTopics && (
                                <span className="rm-node-tag">Topics →</span>
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {hasNextRow && (
                      <div className="rm-turn-band">
                        <div
                          className={`rm-turn-rail ${
                            isReversed ? 'rm-turn-rail--left' : 'rm-turn-rail--right'
                          }`}
                        >
                          <span
                            className={`rm-flow-arrow rm-flow-arrow--down ${
                              lastInFlow.checkpointAfter ? 'rm-flow-arrow--down-above' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        {lastInFlow.checkpointAfter && (
                          <div className="rm-checkpoint-branch">
                            <div
                              className={`rm-dotted-horiz ${
                                isReversed
                                  ? 'rm-dotted-horiz--from-left'
                                  : 'rm-dotted-horiz--from-right'
                              }`}
                            />
                            <span
                              className={`rm-turn-dot ${
                                isReversed ? 'rm-turn-dot--left' : 'rm-turn-dot--right'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="rm-checkpoint">{lastInFlow.checkpointAfter}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      )}

      {/* Stage 3: Topic & Subtopic Roadmap (Class 11th & 12th Chapter 1 — Images 2 & 3 style) */}
      {selectedSubject && currentRoadmap && openTopicView && (
        <main className="rm-container">
          <div className="rm-topbar">
            <button
              type="button"
              className="rm-class-btn rm-class-btn--active"
              onClick={() => setOpenTopicView(false)}
            >
              ← All {selectedSubject} Chapters
            </button>

            <div className="rm-legend">
              <span className="rm-legend-item">
                <span className="rm-swatch-yellow" /> Topic Block
              </span>
              <span className="rm-legend-item">Subtopics &amp; Focus Areas Below Each Topic</span>
            </div>
          </div>

          <section className="rm-canvas">
            <div className="rm-topic-entry">
              <div className="rm-topic-entry-title">
                <h2>{activeFirstChapterTitle}</h2>
              </div>
              <div className="rm-entry-connector rm-entry-connector--topic" aria-hidden="true">
                <span className="rm-entry-top" />
                <span className="rm-entry-horiz" />
                <span className="rm-entry-drop" />
              </div>
            </div>

            {topicRows.map((pair, rIdx) => {
              const isReversed = rIdx % 2 === 1;
              const hasNextPair = rIdx < topicRows.length - 1;
              const slots: Array<TopicNode | null> = [null, null];
              pair.forEach((t, i) => {
                slots[isReversed ? 1 - i : i] = t;
              });
              const hasBoth = Boolean(slots[0] && slots[1]);

              return (
                <div key={rIdx} className="rm-topic-pair-wrap">
                  <div className="rm-topic-row">
                    {hasBoth && (
                      <div className="rm-topic-hrail">
                        <span
                          className={`rm-flow-arrow ${
                            isReversed ? 'rm-flow-arrow--left' : 'rm-flow-arrow--right'
                          }`}
                          style={{ left: '50%' }}
                          aria-hidden="true"
                        />
                      </div>
                    )}

                    {hasNextPair && (
                      <>
                        <div
                          className={`rm-topic-stub ${
                            isReversed ? 'rm-topic-stub--left' : 'rm-topic-stub--right'
                          }`}
                        />
                        <div
                          className={`rm-topic-vturn ${
                            isReversed ? 'rm-topic-vturn--left' : 'rm-topic-vturn--right'
                          }`}
                        >
                          <span className="rm-flow-arrow rm-flow-arrow--down" aria-hidden="true" />
                        </div>
                      </>
                    )}

                    {rIdx > 0 && (
                      <div
                        className={`rm-topic-stub ${
                          rIdx % 2 === 1 ? 'rm-topic-stub--right' : 'rm-topic-stub--left'
                        }`}
                      />
                    )}

                    {slots.map((topic, cIdx) => (
                      <div key={cIdx} className="rm-topic-col">
                        {topic && (
                          <>
                            <div className="rm-topic-head">
                              <span className="rm-topic-order">{topic.order}</span>
                              <div className="rm-topic-box">{topic.title}</div>
                            </div>

                            <div className="rm-subtopics-list">
                              {topic.subtopics.map((sub) => (
                                <div key={sub.id} className="rm-subtopic-group">
                                  <div className="rm-subtopic-title">{sub.title}</div>
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>
        </main>
      )}
    </div>
  );
};
