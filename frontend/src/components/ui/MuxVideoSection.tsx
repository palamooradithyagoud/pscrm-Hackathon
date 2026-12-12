import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MuxPlayer, { MuxPlayerRefAttributes } from '@mux/mux-player-react';
import {
  fetchMuxAssets,
  fetchMuxConfig,
  generateMuxReelsQuiz,
  MuxAssetSummary,
  MuxConfigResponse,
  ReelsQuizResponse,
} from '../../api/muxApi';
import { playCorrectSound, playWrongSound, primeAudioFeedback } from '../../utils/soundFeedback';
import { MathText } from './MathText';

interface ReelItem {
  id: string;
  playbackId: string;
  title: string;
  subject: string;
  meta: string;
}

type FeedSlideItem =
  | {
      kind: 'video';
      id: string;
      videoNumber: number;
      reel: ReelItem;
    }
  | {
      kind: 'quiz';
      id: string;
      playbackIds: string[];
      titles: string[];
      startVideoNumber: number;
    };

interface ReelComment {
  id: string;
  text: string;
}

interface MuxVideoSectionProps {
  onBack?: () => void;
}

const EMPTY_REEL_KEY = 'empty-reel';
const OPTION_KEYS = ['A', 'B', 'C', 'D'];

const getMuxPosterUrl = (playbackId: string): string =>
  `https://image.mux.com/${encodeURIComponent(playbackId)}/thumbnail.jpg?width=720&height=1280&fit_mode=smartcrop`;

function ReelCheckpointQuiz({
  quizId,
  playbackIds,
  titles,
  startVideoNumber,
  quizData,
  loading,
  error,
  hasNextSlide,
  onRetryLoad,
  onContinue,
}: {
  quizId: string;
  playbackIds: string[];
  titles: string[];
  startVideoNumber: number;
  quizData?: ReelsQuizResponse;
  loading: boolean;
  error?: string;
  hasNextSlide: boolean;
  onRetryLoad: () => void;
  onContinue: () => void;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setStep(0);
    setAnswers({});
    setFinished(false);
  }, [quizId, quizData?.quiz_id]);

  if (loading && !quizData) {
    return (
      <div className="gs-reel-quiz-card">
        <div className="gs-reel-quiz-loading">
          <span className="gs-reel-quiz-spinner" aria-hidden="true" />
          <div className="gs-reel-quiz-title">Preparing 3-Question Check…</div>
          <p className="gs-reel-quiz-sub">
            Building MCQs from videos #{startVideoNumber}–#{startVideoNumber + playbackIds.length - 1}
          </p>
        </div>
      </div>
    );
  }

  if (!quizData) {
    return (
      <div className="gs-reel-quiz-card">
        <div className="gs-reel-quiz-loading">
          <div className="gs-reel-quiz-title">Quick Check Unavailable</div>
          <p className="gs-reel-quiz-sub">
            {error || `Could not build questions for ${titles.length || 3} videos yet.`}
          </p>
          <div className="gs-reel-quiz-actions">
            <button type="button" className="gs-reel-quiz-btn-primary" onClick={onRetryLoad}>
              Try Again
            </button>
            {hasNextSlide && (
              <button type="button" className="gs-reel-quiz-btn-ghost" onClick={onContinue}>
                Skip to Next Video ↓
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const questions = quizData.questions;
  const currentQ = questions[step] ?? questions[0];
  const selectedIdx = currentQ ? answers[currentQ.id] : undefined;
  const isAnswered = selectedIdx !== undefined;
  const isRight = isAnswered && selectedIdx === currentQ.correct_index;

  const totalScore = questions.reduce(
    (sum, q) => sum + (answers[q.id] === q.correct_index ? 1 : 0),
    0,
  );

  const handlePickOption = (optIdx: number) => {
    if (!currentQ || isAnswered) return;
    primeAudioFeedback();
    if (optIdx === currentQ.correct_index) {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }));
  };

  const handleNextOrFinish = () => {
    if (step < questions.length - 1) {
      setStep((s) => s + 1);
    } else {
      setFinished(true);
    }
  };

  const handleRestartQuiz = () => {
    setAnswers({});
    setStep(0);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className="gs-reel-quiz-card">
        <div className="gs-reel-quiz-head">
          <span className="gs-reel-subject-tag">Trick Bits Check</span>
          <span className="gs-reel-meta-tag">Videos #{startVideoNumber}–#{startVideoNumber + playbackIds.length - 1}</span>
        </div>

        <div className="gs-reel-quiz-summary">
          <div className="gs-reel-quiz-score">
            Score: {totalScore} / {questions.length}
          </div>
          <p className="gs-reel-quiz-sub">
            {totalScore === questions.length
              ? 'Clean sweep across all 3 reels!'
              : 'Quick recap from the previous 3 videos:'}
          </p>

          <div className="gs-reel-quiz-recap-list">
            {questions.map((q) => {
              const ok = answers[q.id] === q.correct_index;
              return (
                <div key={q.id} className={`gs-reel-quiz-recap-row ${ok ? 'is-ok' : 'is-miss'}`}>
                  <span className="gs-reel-quiz-recap-status">{ok ? '✓' : '✕'}</span>
                  <div className="gs-reel-quiz-recap-copy">
                    <strong>
                      Video #{startVideoNumber + q.video_index - 1}: {q.video_topic}
                    </strong>
                    <span>{ok ? 'Mastered' : `Check ${OPTION_KEYS[q.correct_index]}: `}</span>
                    {!ok && <MathText text={q.explanation} />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="gs-reel-quiz-actions">
            <button type="button" className="gs-reel-quiz-btn-ghost" onClick={handleRestartQuiz}>
              Retry Quiz
            </button>
            {hasNextSlide && (
              <button type="button" className="gs-reel-quiz-btn-primary" onClick={onContinue}>
                Next Video ↓
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gs-reel-quiz-card">
      <div className="gs-reel-quiz-head">
        <span className="gs-reel-subject-tag">Trick Check</span>
        <span className="gs-reel-meta-tag">
          Q{step + 1} / {questions.length}
        </span>
      </div>

      <div className="gs-reel-quiz-source-pill">
        From Video #{startVideoNumber + currentQ.video_index - 1} · {currentQ.video_topic}
      </div>

      <div className="gs-reel-quiz-prompt">
        <MathText text={currentQ.prompt} />
      </div>

      <div className="gs-reel-quiz-options">
        {currentQ.options.map((opt, optIdx) => {
          const isPicked = selectedIdx === optIdx;
          const showCorrect = isAnswered && optIdx === currentQ.correct_index;
          const showWrong = isAnswered && isPicked && optIdx !== currentQ.correct_index;
          let cls = 'gs-reel-quiz-opt';
          if (showCorrect) cls += ' is-correct';
          else if (showWrong) cls += ' is-wrong';

          return (
            <button
              key={`${currentQ.id}-${optIdx}`}
              type="button"
              className={cls}
              disabled={isAnswered}
              onClick={() => handlePickOption(optIdx)}
            >
              <span className="gs-reel-quiz-opt-key">{OPTION_KEYS[optIdx]}</span>
              <span className="gs-reel-quiz-opt-text">
                <MathText text={opt} />
              </span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className={`gs-reel-quiz-feedback ${isRight ? 'is-ok' : 'is-miss'}`}>
          <strong>
            {isRight ? 'Correct!' : `Correct option: ${OPTION_KEYS[currentQ.correct_index]}.`}
          </strong>{' '}
          <MathText text={currentQ.explanation} />
        </div>
      )}

      <div className="gs-reel-quiz-footer">
        {isAnswered ? (
          <button type="button" className="gs-reel-quiz-btn-primary" onClick={handleNextOrFinish}>
            {step < questions.length - 1 ? 'Next Question →' : 'View Score'}
          </button>
        ) : (
          hasNextSlide && (
            <button type="button" className="gs-reel-quiz-btn-ghost" onClick={onContinue}>
              Skip Quiz ↓
            </button>
          )
        )}
      </div>
    </div>
  );
}

export const MuxVideoSection: React.FC<MuxVideoSectionProps> = ({ onBack }) => {
  const [config, setConfig] = useState<MuxConfigResponse | null>(null);
  const [assets, setAssets] = useState<MuxAssetSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [commentsById, setCommentsById] = useState<Record<string, ReelComment[]>>({});
  const [commentReelId, setCommentReelId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState('');

  const [quizzesByKey, setQuizzesByKey] = useState<Record<string, ReelsQuizResponse>>({});
  const [quizLoadingByKey, setQuizLoadingByKey] = useState<Record<string, boolean>>({});
  const [quizErrorByKey, setQuizErrorByKey] = useState<Record<string, string>>({});
  const requestedQuizKeysRef = useRef<Set<string>>(new Set());

  const feedRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const playerRef = useRef<MuxPlayerRefAttributes | null>(null);

  const loadMuxData = useCallback(async () => {
    try {
      const [cfg, assetRes] = await Promise.all([fetchMuxConfig(), fetchMuxAssets()]);
      setConfig(cfg);
      setAssets(assetRes.items);
    } catch {
      // Leave reels empty if backend is unreachable
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadMuxData();
  }, [loadMuxData]);

  const reels = useMemo<ReelItem[]>(() => {
    const assetReels: ReelItem[] = assets
      .filter((asset): asset is MuxAssetSummary & { playback_id: string } => Boolean(asset.playback_id))
      .map((asset) => ({
        id: `asset-${asset.id}`,
        playbackId: asset.playback_id,
        title: asset.passthrough || `Trick Bit ${asset.id.slice(0, 6)}`,
        subject: 'Trick Bits',
        meta: asset.duration ? `${Math.round(asset.duration)}s` : asset.status,
      }));

    if (assetReels.length > 0) {
      return assetReels;
    }

    const lessons = (config?.lessons ?? []).map((lesson) => ({
      id: lesson.id,
      playbackId: lesson.playbackId,
      title: lesson.title,
      subject: lesson.subject,
      meta: lesson.durationLabel,
    }));

    if (lessons.length > 0) {
      return lessons;
    }

    const defaultId = config?.defaultPlaybackId?.trim();
    if (defaultId) {
      return [
        {
          id: 'default-reel',
          playbackId: defaultId,
          title: 'Mux Stream',
          subject: 'Mux',
          meta: '9:16',
        },
      ];
    }

    return [];
  }, [assets, config]);

  // Interleave a 3-question quiz slide right after every batch of 3 videos
  const feedSlides = useMemo<FeedSlideItem[]>(() => {
    const out: FeedSlideItem[] = [];
    for (let i = 0; i < reels.length; i += 1) {
      out.push({
        kind: 'video',
        id: reels[i].id,
        videoNumber: i + 1,
        reel: reels[i],
      });
      if ((i + 1) % 3 === 0) {
        const batch = reels.slice(i - 2, i + 1);
        const pbIds = batch.map((r) => r.playbackId);
        const batchTitles = batch.map((r) => r.title);
        out.push({
          kind: 'quiz',
          id: `quiz-${pbIds.join('-')}`,
          playbackIds: pbIds,
          titles: batchTitles,
          startVideoNumber: i - 1,
        });
      }
    }
    return out;
  }, [reels]);

  const fetchQuizForSlide = useCallback(async (quizId: string, playbackIds: string[], titles: string[], force = false) => {
    if (!force && requestedQuizKeysRef.current.has(quizId)) return;
    requestedQuizKeysRef.current.add(quizId);
    setQuizLoadingByKey((prev) => ({ ...prev, [quizId]: true }));
    setQuizErrorByKey((prev) => {
      const next = { ...prev };
      delete next[quizId];
      return next;
    });
    try {
      const res = await generateMuxReelsQuiz(playbackIds, titles);
      setQuizzesByKey((prev) => ({ ...prev, [quizId]: res }));
    } catch (err) {
      setQuizErrorByKey((prev) => ({
        ...prev,
        [quizId]: err instanceof Error ? err.message : 'Unable to generate quiz',
      }));
    } finally {
      setQuizLoadingByKey((prev) => ({ ...prev, [quizId]: false }));
    }
  }, []);

  // Proactively pre-fetch checkpoint quizzes right after videos load so slide 4 renders instantaneously
  useEffect(() => {
    for (const slide of feedSlides) {
      if (slide.kind === 'quiz') {
        void fetchQuizForSlide(slide.id, slide.playbackIds, slide.titles);
      }
    }
  }, [feedSlides, fetchQuizForSlide]);

  useEffect(() => {
    if (feedSlides.length > 0 && activeIndex >= feedSlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, feedSlides.length]);

  useEffect(() => {
    const root = feedRef.current;
    if (!root || feedSlides.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const rawIdx = entry.target.getAttribute('data-reel-index');
            const parsed = rawIdx ? Number(rawIdx) : NaN;
            if (!Number.isNaN(parsed)) {
              setActiveIndex(parsed);
              setIsPaused(false);
            }
          }
        }
      },
      { root, threshold: [0.6] },
    );

    slideRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, [feedSlides]);

  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.muted = isMuted;
    }
  }, [isMuted, activeIndex]);

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      if (playerRef.current) {
        playerRef.current.muted = next;
      }
      return next;
    });
  };

  const handleTogglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.paused) {
      void player.play();
      setIsPaused(false);
    } else {
      player.pause();
      setIsPaused(true);
    }
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSave = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentReelId) return;
    const trimmed = commentInput.trim();
    if (!trimmed) return;
    setCommentsById((prev) => ({
      ...prev,
      [commentReelId]: [...(prev[commentReelId] ?? []), { id: `${Date.now()}`, text: trimmed }],
    }));
    setCommentInput('');
  };

  const scrollToSlide = (targetIdx: number) => {
    const targetNode = slideRefs.current[targetIdx];
    targetNode?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderRightActions = (reelId: string) => {
    const isLiked = Boolean(likedIds[reelId]);
    const isSaved = Boolean(savedIds[reelId]);
    const commentCount = (commentsById[reelId] ?? []).length;

    return (
      <div className="gs-reel-rail">
        <button
          type="button"
          className={`gs-reel-action-btn ${isLiked ? 'gs-reel-action-btn--liked' : ''}`}
          onClick={() => toggleLike(reelId)}
          aria-label={isLiked ? 'Unlike reel' : 'Like reel'}
          aria-pressed={isLiked}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill={isLiked ? 'currentColor' : 'none'}
            aria-hidden="true"
          >
            <path
              d="M12 20.5L10.55 19.18C5.4 14.51 2 11.43 2 7.65C2 4.56 4.42 2.15 7.5 2.15C9.24 2.15 10.91 2.96 12 4.24C13.09 2.96 14.76 2.15 16.5 2.15C19.58 2.15 22 4.56 22 7.65C22 11.43 18.6 14.51 13.45 19.19L12 20.5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
          <span className="gs-reel-action-label">{isLiked ? 'Liked' : 'Like'}</span>
        </button>

        <button
          type="button"
          className="gs-reel-action-btn"
          onClick={() => setCommentReelId(reelId)}
          aria-label="Comments"
        >
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21 11.5C21 16.19 16.97 20 12 20C10.55 20 9.18 19.68 7.97 19.1L3 20.5L4.35 16.3C3.5 14.92 3 13.27 3 11.5C3 6.81 7.03 3 12 3C16.97 3 21 6.81 21 11.5Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
          <span className="gs-reel-action-label">
            {commentCount > 0 ? commentCount : 'Comment'}
          </span>
        </button>

        <button
          type="button"
          className={`gs-reel-action-btn ${isSaved ? 'gs-reel-action-btn--saved' : ''}`}
          onClick={() => toggleSave(reelId)}
          aria-label={isSaved ? 'Remove bookmark' : 'Save reel'}
          aria-pressed={isSaved}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill={isSaved ? 'currentColor' : 'none'}
            aria-hidden="true"
          >
            <path
              d="M6 4C6 3.45 6.45 3 7 3H17C17.55 3 18 3.45 18 4V21L12 17.5L6 21V4Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
          <span className="gs-reel-action-label">{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>
    );
  };

  const activeComments = commentReelId ? (commentsById[commentReelId] ?? []) : [];
  const currentSlide = feedSlides[activeIndex];
  const isCurrentQuiz = currentSlide?.kind === 'quiz';

  return (
    <div className="gs-reels-stage">
      {/* Top Overlay: Left Back Button & Right Mute Button (on videos) */}
      <div className="gs-reels-topbar">
        <button
          type="button"
          className="gs-reel-top-circle"
          onClick={onBack}
          aria-label="Back to Home"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M15 18L9 12L15 6"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {!isCurrentQuiz && (
          <button
            type="button"
            className="gs-reel-top-circle"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
          >
            {isMuted ? (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11 5L6 9H2V15H6L11 19V5Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M22 9L16 15M16 9L22 15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M11 5L6 9H2V15H6L11 19V5Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M15.54 8.46C16.48 9.4 17 10.67 17 12C17 13.33 16.48 14.6 15.54 15.54M18.68 5.32C20.43 7.08 21.42 9.48 21.42 12C21.42 14.52 20.43 16.92 18.68 18.68"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* Full-Screen 9:16 Reels Feed + 3-Video Quiz Checkpoints */}
      <div ref={feedRef} className="gs-reels-feed" aria-label="9:16 Reels Feed">
        {feedSlides.length === 0 ? (
          <div className="gs-reel-slide">
            <div className="gs-reel-frame">
              {loaded && (
                <div className="gs-reel-empty-state">
                  <span className="gs-reel-empty-title">No videos yet</span>
                </div>
              )}
              {renderRightActions(EMPTY_REEL_KEY)}
            </div>
          </div>
        ) : (
          feedSlides.map((slide, idx) => {
            const isActive = idx === activeIndex;

            if (slide.kind === 'quiz') {
              const hasNext = idx < feedSlides.length - 1;
              return (
                <div
                  key={slide.id}
                  ref={(el) => {
                    slideRefs.current[idx] = el;
                  }}
                  data-reel-index={idx}
                  className="gs-reel-slide"
                >
                  <div className="gs-reel-frame gs-reel-frame--quiz">
                    <ReelCheckpointQuiz
                      quizId={slide.id}
                      playbackIds={slide.playbackIds}
                      titles={slide.titles}
                      startVideoNumber={slide.startVideoNumber}
                      quizData={quizzesByKey[slide.id]}
                      loading={Boolean(quizLoadingByKey[slide.id])}
                      error={quizErrorByKey[slide.id]}
                      hasNextSlide={hasNext}
                      onRetryLoad={() =>
                        void fetchQuizForSlide(slide.id, slide.playbackIds, slide.titles, true)
                      }
                      onContinue={() => scrollToSlide(idx + 1)}
                    />
                  </div>
                </div>
              );
            }

            const { reel, videoNumber } = slide;
            const posterUrl = getMuxPosterUrl(reel.playbackId);

            return (
              <div
                key={reel.id}
                ref={(el) => {
                  slideRefs.current[idx] = el;
                }}
                data-reel-index={idx}
                className="gs-reel-slide"
              >
                <div className="gs-reel-frame">
                  {isActive ? (
                    <MuxPlayer
                      ref={playerRef}
                      key={reel.id}
                      playbackId={reel.playbackId}
                      envKey={config?.envKey || undefined}
                      streamType="on-demand"
                      autoPlay={isMuted ? 'muted' : 'any'}
                      muted={isMuted}
                      loop
                      playsInline
                      accentColor="#e6007e"
                      poster={posterUrl}
                      title={reel.title}
                      metadata={{
                        video_id: reel.playbackId,
                        video_title: reel.title,
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'block',
                        '--media-object-fit': 'cover',
                        '--media-object-position': 'center',
                        '--controls': 'none',
                        '--controls-backdrop-color': 'transparent',
                      }}
                    />
                  ) : (
                    <img
                      src={posterUrl}
                      alt={reel.title}
                      className="gs-reel-poster"
                      loading="lazy"
                    />
                  )}

                  {/* Tap-to-Play/Pause Surface */}
                  <button
                    type="button"
                    className="gs-reel-tap-layer"
                    onClick={handleTogglePlay}
                    aria-label={isPaused ? 'Play reel' : 'Pause reel'}
                  >
                    {isActive && isPaused && (
                      <span className="gs-reel-paused-pill" aria-hidden="true">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5.5V18.5L19 12L8 5.5Z" />
                        </svg>
                      </span>
                    )}
                  </button>

                  {/* Bottom-Left Reel Caption */}
                  <div className="gs-reel-caption-overlay">
                    <div className="gs-reel-tags">
                      <span className="gs-reel-subject-tag">{reel.subject} #{videoNumber}</span>
                      <span className="gs-reel-meta-tag">{reel.meta}</span>
                    </div>
                    <h2 className="gs-reel-title">{reel.title}</h2>
                  </div>

                  {/* Right-Bottom Reel Actions: Like, Comment, Save Only */}
                  {renderRightActions(reel.id)}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Compact Comments Sheet when Comment icon is tapped */}
      {commentReelId && (
        <div
          className="gs-studio-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Reel Comments"
          onClick={() => setCommentReelId(null)}
        >
          <div className="gs-studio-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="gs-studio-head">
              <h3 className="gs-mux-subtitle">Comments</h3>
              <button
                type="button"
                className="gs-mux-refresh-btn"
                onClick={() => setCommentReelId(null)}
              >
                Close
              </button>
            </div>

            <div className="gs-reel-comments-list">
              {activeComments.length === 0 ? (
                <p className="gs-mux-hint">No comments yet. Ask a doubt or leave a note.</p>
              ) : (
                activeComments.map((item) => (
                  <div key={item.id} className="gs-reel-comment-item">
                    {item.text}
                  </div>
                ))
              )}
            </div>

            <form className="gs-mux-form" onSubmit={handleAddComment}>
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add a comment…"
                className="gs-mux-input"
                aria-label="Comment input"
              />
              <button type="submit" className="gs-mux-btn-primary">
                Post
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
