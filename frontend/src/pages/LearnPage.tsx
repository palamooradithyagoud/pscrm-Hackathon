import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatViewCount,
  JeeLessonVideo,
  JeeSubjectFilter,
  searchJeeMainLessons,
} from '../api/youtubeLearnApi';
import '../styles/learnPage.css';

interface LearnPageProps {
  onBack?: () => void;
}

const SUBJECT_FILTERS: JeeSubjectFilter[] = ['All', 'Physics', 'Chemistry', 'Mathematics'];

const SUGGESTED_TOPICS: Array<{ label: string; subject: JeeSubjectFilter }> = [
  { label: 'Rotational Motion', subject: 'Physics' },
  { label: 'Electrostatics', subject: 'Physics' },
  { label: 'Current Electricity', subject: 'Physics' },
  { label: 'General Organic Chemistry', subject: 'Chemistry' },
  { label: 'Chemical Bonding', subject: 'Chemistry' },
  { label: 'Coordination Compounds', subject: 'Chemistry' },
  { label: 'Definite Integration', subject: 'Mathematics' },
  { label: 'Vectors & 3D Geometry', subject: 'Mathematics' },
];

export const LearnPage: React.FC<LearnPageProps> = ({ onBack }) => {
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [subject, setSubject] = useState<JeeSubjectFilter>('All');
  const [videos, setVideos] = useState<JeeLessonVideo[]>([]);
  const [activeVideo, setActiveVideo] = useState<JeeLessonVideo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);

  const runSearch = useCallback(async (queryText: string, subjFilter: JeeSubjectFilter) => {
    setLoading(true);
    setError(null);
    setBlockedReason(null);
    try {
      const res = await searchJeeMainLessons({ query: queryText, subject: subjFilter });
      setVideos(res.items);
      if (res.blockedReason) {
        setBlockedReason(res.blockedReason);
      }
      setActiveVideo((prev) =>
        prev && res.items.some((v) => v.id === prev.id) ? prev : null,
      );
    } catch (err) {
      setVideos([]);
      setError(err instanceof Error ? err.message : 'Unable to fetch JEE Main lessons.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runSearch('', 'All');
  }, [runSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setSubmittedQuery(cleaned);
    void runSearch(cleaned, subject);
  };

  const handleSelectSubject = (nextSubject: JeeSubjectFilter) => {
    setSubject(nextSubject);
    void runSearch(submittedQuery, nextSubject);
  };

  const handleTopicChipClick = (topic: string, topicSubject: JeeSubjectFilter) => {
    setSearchInput(topic);
    setSubmittedQuery(topic);
    setSubject(topicSubject);
    void runSearch(topic, topicSubject);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSubmittedQuery('');
    void runSearch('', subject);
  };

  const handleSelectVideo = (video: JeeLessonVideo) => {
    setActiveVideo(video);
    window.setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  return (
    <div className="lrn-viewport">
      <header className="lrn-header">
        <div className="lrn-header-inner">
          <div className="lrn-header-left">
            {onBack && (
              <button type="button" className="lrn-back-btn" onClick={onBack}>
                ← Back
              </button>
            )}
            <div className="lrn-brand-title">
              <img src="/rankup-logo.png" alt="RankUp" className="lrn-brand-logo" />
              <div>
                <h1>Learn</h1>
                <p>JEE Main Video Lessons</p>
              </div>
            </div>
          </div>
          <span className="lrn-scope-pill">JEE Main Only</span>
        </div>
      </header>

      <main className="lrn-container">
        <section className="lrn-search-panel" aria-label="Search JEE Main Lessons">
          <form className="lrn-search-form" onSubmit={handleSearchSubmit}>
            <div className="lrn-search-input-wrap">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                className="lrn-search-icon"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M16.5 16.5L21 21"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search JEE Main lessons (e.g. Electrostatics, Integration, GOC)..."
                aria-label="Search JEE Main lessons"
                className="lrn-search-input"
              />
              {searchInput && (
                <button
                  type="button"
                  className="lrn-search-clear"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
            <button type="submit" className="lrn-search-btn" disabled={loading}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </form>

          <div className="lrn-filter-row" role="tablist" aria-label="Filter by JEE Subject">
            {SUBJECT_FILTERS.map((subj) => (
              <button
                key={subj}
                type="button"
                role="tab"
                aria-selected={subject === subj}
                className={`lrn-subject-pill ${subject === subj ? 'lrn-subject-pill--active' : ''}`}
                onClick={() => handleSelectSubject(subj)}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="lrn-topics-strip" aria-label="Popular JEE Main Topics">
            {SUGGESTED_TOPICS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="lrn-topic-chip"
                onClick={() => handleTopicChipClick(item.label, item.subject)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {activeVideo && (
          <section ref={playerRef} className="lrn-player-card" aria-label="Video Lesson Player">
            <div className="lrn-player-frame-wrap">
              <iframe
                src={activeVideo.embedUrl}
                title={activeVideo.title}
                className="lrn-player-iframe"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="lrn-player-meta">
              <div className="lrn-player-top">
                <h2 className="lrn-player-title">{activeVideo.title}</h2>
                <button
                  type="button"
                  className="lrn-player-close"
                  onClick={() => setActiveVideo(null)}
                >
                  Close Player
                </button>
              </div>
              <div className="lrn-player-badges">
                <span className="lrn-badge lrn-badge--accent">{activeVideo.subjectTag}</span>
                <span className="lrn-badge">{activeVideo.channelTitle}</span>
                <span className="lrn-badge">{activeVideo.durationLabel}</span>
                {activeVideo.viewCount > 0 && (
                  <span className="lrn-badge">{formatViewCount(activeVideo.viewCount)}</span>
                )}
              </div>
              {activeVideo.description && (
                <p className="lrn-player-desc">{activeVideo.description}</p>
              )}
            </div>
          </section>
        )}

        <div className="lrn-status-bar">
          <span>
            {loading
              ? 'Loading JEE Main lessons…'
              : submittedQuery
                ? `Showing ${videos.length} JEE Main lesson${videos.length === 1 ? '' : 's'} for "${submittedQuery}"`
                : `${videos.length} curated JEE Main lessons${subject === 'All' ? '' : ` • ${subject}`}`}
          </span>
        </div>

        {loading ? (
          <div className="lrn-skeleton-grid" aria-label="Loading lessons">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="lrn-skeleton-card" />
            ))}
          </div>
        ) : error ? (
          <div className="lrn-state-box lrn-state-box--error">
            <h3>Could not load JEE Main lessons</h3>
            <p>{error}</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="lrn-state-box">
            <h3>No JEE Main lessons found</h3>
            <p>
              {blockedReason ||
                'Try searching a JEE Main Physics, Chemistry, or Mathematics chapter such as Rotational Motion, Chemical Bonding, or Definite Integration.'}
            </p>
          </div>
        ) : (
          <div className="lrn-grid">
            {videos.map((video) => {
              const isPlaying = activeVideo?.id === video.id;
              return (
                <button
                  key={video.id}
                  type="button"
                  className={`lrn-card ${isPlaying ? 'lrn-card--active' : ''}`}
                  onClick={() => handleSelectVideo(video)}
                >
                  <div className="lrn-thumb-wrap">
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      className="lrn-thumb"
                    />
                    <span className="lrn-play-chip">{video.subjectTag}</span>
                    <span className="lrn-duration-pill">{video.durationLabel}</span>
                  </div>
                  <div className="lrn-card-body">
                    <h3 className="lrn-card-title">{video.title}</h3>
                    <div className="lrn-card-channel">{video.channelTitle}</div>
                    <div className="lrn-card-foot">
                      <span>{formatViewCount(video.viewCount) || 'JEE Main'}</span>
                      <span>{isPlaying ? 'Playing' : 'Watch Lesson →'}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
