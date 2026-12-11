import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  FLASH_BOOK_SUBJECTS,
  FlashBookSubjectMeta,
  FlashBookUnitEntry,
  FlashCardItem,
  FlashSubjectId,
  FlashUnitMeta,
  MATH_UNIT_1_FLASHCARDS,
} from '../data/flashCardsData';
import { MathText } from '../components/ui/MathText';
import '../styles/getStartedDesign.css';
import '../styles/flashCards.css';

interface FlashCardsPageProps {
  onBack?: () => void;
  onPracticeJee?: () => void;
}

type BookStage = 'subjects' | 'units' | 'cards';
type CardFilter = 'all' | 'revise' | 'memorized' | 'bookmarked';
type CardStatus = 'memorized' | 'revise';

const STATUS_STORAGE_KEY = 'rankup_flashcards_status_v2';
const BOOKMARK_STORAGE_KEY = 'rankup_flashcards_bookmarks_v2';

function loadStatusMap(): Record<string, CardStatus> {
  try {
    const raw = JSON.parse(localStorage.getItem(STATUS_STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? (raw as Record<string, CardStatus>) : {};
  } catch {
    return {};
  }
}

function loadBookmarkIds(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOKMARK_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? new Set(raw.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

/** Compact inline visual diagram shown inside the clean white formula card (Image 3 style). */
const MiniConceptSketch: React.FC<{ cardId: string }> = ({ cardId }) => {
  switch (cardId) {
    case 'set-rep':
      return (
        <svg viewBox="0 0 110 44" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <path d="M16 6C10 6 9 10 9 16V19C9 21 7 22 5 22C7 22 9 23 9 25V28C9 34 10 38 16 38" stroke="#6a48eb" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M94 6C100 6 101 10 101 16V19C101 21 103 22 105 22C103 22 101 23 101 25V28C101 34 100 38 94 38" stroke="#6a48eb" strokeWidth="1.8" strokeLinecap="round" />
          <text x="55" y="26" textAnchor="middle" fill="#5232d4" fontSize="11" fontWeight="700">a, b, c</text>
        </svg>
      );
    case 'power-set':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <line x1="55" y1="10" x2="34" y2="23" stroke="#8e8e93" strokeWidth="1.2" />
          <line x1="55" y1="10" x2="76" y2="23" stroke="#8e8e93" strokeWidth="1.2" />
          <line x1="34" y1="23" x2="55" y2="36" stroke="#8e8e93" strokeWidth="1.2" />
          <line x1="76" y1="23" x2="55" y2="36" stroke="#8e8e93" strokeWidth="1.2" />
          <circle cx="55" cy="10" r="4" fill="#e9e4ff" stroke="#6a48eb" strokeWidth="1.3" />
          <circle cx="34" cy="23" r="4" fill="#e9e4ff" stroke="#6a48eb" strokeWidth="1.3" />
          <circle cx="76" cy="23" r="4" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.3" />
          <circle cx="55" cy="36" r="4" fill="#fff7db" stroke="#d97706" strokeWidth="1.3" />
        </svg>
      );
    case 'union-intersection':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="44" cy="23" r="15" fill="rgba(106,72,235,0.12)" stroke="#6a48eb" strokeWidth="1.5" />
          <circle cx="64" cy="23" r="15" fill="rgba(214,31,132,0.12)" stroke="#d61f84" strokeWidth="1.5" />
          <text x="36" y="26" fill="#5232d4" fontSize="9.5" fontWeight="800">A</text>
          <text x="69" y="26" fill="#c7006d" fontSize="9.5" fontWeight="800">B</text>
        </svg>
      );
    case 'complement-demorgan':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="14" y="4" width="82" height="38" rx="7" fill="rgba(255,224,138,0.3)" stroke="#d97706" strokeWidth="1.3" />
          <circle cx="47" cy="23" r="11" fill="#ffffff" stroke="#6a48eb" strokeWidth="1.4" />
          <circle cx="62" cy="23" r="11" fill="#ffffff" stroke="#d61f84" strokeWidth="1.4" />
          <text x="21" y="15" fill="#b45309" fontSize="8.5" fontWeight="800">U</text>
        </svg>
      );
    case 'algebraic-laws':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="44" cy="23" r="15" fill="rgba(31,157,97,0.14)" stroke="#1f9d61" strokeWidth="1.5" />
          <circle cx="64" cy="23" r="15" fill="rgba(31,157,97,0.14)" stroke="#1f9d61" strokeWidth="1.5" />
          <ellipse cx="54" cy="23" rx="5" ry="11" fill="#ffffff" stroke="#1f9d61" strokeWidth="1.1" />
        </svg>
      );
    case 'cartesian-relations':
    case 'function-basics':
    case 'one-one-injective':
    case 'onto-into':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <ellipse cx="28" cy="23" rx="12" ry="17" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.4" />
          <ellipse cx="82" cy="23" rx="12" ry="17" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.4" />
          <path d="M32 14L77 14M32 23L77 23M32 32L77 32" stroke="#6a48eb" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'reflexive-irreflexive':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          {[30, 55, 80].map((cx) => (
            <g key={cx}>
              <path d={`M ${cx - 5} 24 C ${cx - 10} 7, ${cx + 10} 7, ${cx + 5} 24`} stroke="#d61f84" strokeWidth="1.4" />
              <circle cx={cx} cy="30" r="6" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.3" />
            </g>
          ))}
        </svg>
      );
    case 'symmetric-antisymmetric':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="28" cy="23" r="8" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.4" />
          <circle cx="82" cy="23" r="8" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.4" />
          <path d="M38 17C48 10 62 10 72 17" stroke="#6a48eb" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M72 29C62 36 48 36 38 29" stroke="#d61f84" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'transitive-equivalence':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="14" y="10" width="24" height="26" rx="7" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.3" />
          <rect x="43" y="10" width="24" height="26" rx="7" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.3" />
          <rect x="72" y="10" width="24" height="26" rx="7" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
        </svg>
      );
    case 'bijective-inverse':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <line x1="25" y1="40" x2="85" y2="6" stroke="#8e8e93" strokeWidth="1.1" strokeDasharray="3 2" />
          <path d="M28 36C44 32 58 18 76 8" stroke="#6a48eb" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M34 39C54 27 66 15 82 11" stroke="#d61f84" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    /* Chemistry Unit 1 sketches */
    case 'chem-matter-nature':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="10" y="10" width="22" height="26" rx="5" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
          <circle cx="17" cy="18" r="2.2" fill="#1f9d61" />
          <circle cx="25" cy="18" r="2.2" fill="#1f9d61" />
          <circle cx="17" cy="28" r="2.2" fill="#1f9d61" />
          <circle cx="25" cy="28" r="2.2" fill="#1f9d61" />
          <rect x="44" y="10" width="22" height="26" rx="5" fill="#eef4ff" stroke="#3b82f6" strokeWidth="1.3" />
          <circle cx="51" cy="22" r="2.2" fill="#3b82f6" />
          <circle cx="59" cy="29" r="2.2" fill="#3b82f6" />
          <rect x="78" y="10" width="22" height="26" rx="5" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.3" />
          <circle cx="85" cy="16" r="2" fill="#d61f84" />
          <circle cx="94" cy="29" r="2" fill="#d61f84" />
        </svg>
      );
    case 'chem-dalton-theory':
    case 'chem-atom-molecule':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="28" cy="23" r="10" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.5" />
          <circle cx="68" cy="24" r="8" fill="#eef4ff" stroke="#3b82f6" strokeWidth="1.4" />
          <circle cx="85" cy="17" r="6" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.4" />
          <circle cx="85" cy="31" r="6" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.4" />
          <path d="M74 20L80 18M74 28L80 30" stroke="#171717" strokeWidth="1.3" />
        </svg>
      );
    case 'chem-laws-combination':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <path d="M22 36H88M55 10V36M28 16H82" stroke="#1f9d61" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="28" cy="24" r="6" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
          <circle cx="82" cy="24" r="6" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
        </svg>
      );
    case 'chem-atomic-mass':
    case 'chem-mole-concept':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="55" cy="23" r="11" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.5" />
          <text x="55" y="26.5" textAnchor="middle" fill="#15803d" fontSize="9" fontWeight="800">mol</text>
          <path d="M18 23H42M68 23H92" stroke="#1f9d61" strokeWidth="1.4" strokeLinecap="round" />
          <text x="16" y="18" fill="#4a4a52" fontSize="8" fontWeight="700">m/M</text>
          <text x="76" y="18" fill="#4a4a52" fontSize="8" fontWeight="700">N/NA</text>
        </svg>
      );
    case 'chem-percentage-comp':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="14" y="15" width="82" height="16" rx="8" fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1.2" />
          <rect x="14" y="15" width="52" height="16" rx="8" fill="#bbf7d0" stroke="#1f9d61" strokeWidth="1.2" />
          <text x="40" y="26" textAnchor="middle" fill="#14532d" fontSize="8.5" fontWeight="800">%X</text>
          <text x="80" y="26" textAnchor="middle" fill="#5f5f66" fontSize="8.5" fontWeight="700">%Y</text>
        </svg>
      );
    case 'chem-empirical-molecular':
    case 'chem-stoichiometry':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="12" y="12" width="32" height="22" rx="7" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
          <text x="28" y="26" textAnchor="middle" fill="#15803d" fontSize="9" fontWeight="800">Emp</text>
          <path d="M46 23H64" stroke="#171717" strokeWidth="1.5" strokeLinecap="round" />
          <text x="55" y="17" textAnchor="middle" fill="#c7006d" fontSize="8.5" fontWeight="800">× n</text>
          <rect x="66" y="12" width="32" height="22" rx="7" fill="#eef4ff" stroke="#3b82f6" strokeWidth="1.3" />
          <text x="82" y="26" textAnchor="middle" fill="#1d4ed8" fontSize="9" fontWeight="800">Mol</text>
        </svg>
      );

    /* Physics Unit 1 sketches */
    case 'phy-si-units':
    case 'phy-derived-units':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="55" cy="23" r="17" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.4" />
          <text x="55" y="26" textAnchor="middle" fill="#c7006d" fontSize="9" fontWeight="800">7 SI</text>
          <circle cx="22" cy="14" r="5" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.2" />
          <circle cx="88" cy="14" r="5" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.2" />
          <circle cx="22" cy="34" r="5" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.2" />
          <circle cx="88" cy="34" r="5" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.2" />
        </svg>
      );
    case 'phy-sig-figs':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="14" y="11" width="82" height="24" rx="8" fill="#fff7ed" stroke="#f97316" strokeWidth="1.3" />
          <text x="55" y="26.5" textAnchor="middle" fill="#9a3412" fontSize="11" fontWeight="800">2.300</text>
        </svg>
      );
    case 'phy-least-count':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <rect x="12" y="10" width="86" height="12" rx="3" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.2" />
          <rect x="28" y="24" width="54" height="12" rx="3" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.2" />
          <path d="M24 10V17M38 10V17M52 10V17M66 10V17M80 10V17" stroke="#6a48eb" strokeWidth="1.1" />
          <path d="M36 24V31M48 24V31M60 24V31M72 24V31" stroke="#d61f84" strokeWidth="1.1" />
        </svg>
      );
    case 'phy-error-types':
    case 'phy-error-propagation':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <path d="M20 23H90M20 16V30M90 16V30" stroke="#d61f84" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="55" cy="23" r="5" fill="#d61f84" />
          <text x="55" y="12" textAnchor="middle" fill="#c7006d" fontSize="8.5" fontWeight="800">a ± Δa</text>
        </svg>
      );
    case 'phy-dimensions':
    case 'phy-dimensional-analysis':
    case 'phy-dimensional-limits':
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <path d="M22 9H15V37H22M88 9H95V37H88" stroke="#6a48eb" strokeWidth="2" strokeLinecap="round" />
          <text x="55" y="27" textAnchor="middle" fill="#5232d4" fontSize="11" fontWeight="800">M L T</text>
        </svg>
      );

    case 'composition-functions':
    default:
      return (
        <svg viewBox="0 0 110 46" className="fc-mini-sketch" fill="none" aria-hidden="true">
          <circle cx="20" cy="27" r="9" fill="#f5f3ff" stroke="#6a48eb" strokeWidth="1.3" />
          <circle cx="55" cy="27" r="9" fill="#fdf2f8" stroke="#d61f84" strokeWidth="1.3" />
          <circle cx="90" cy="27" r="9" fill="#ecfdf3" stroke="#1f9d61" strokeWidth="1.3" />
          <path d="M30 27H45M65 27H80" stroke="#171717" strokeWidth="1.3" />
          <path d="M24 16C42 4 68 4 86 16" stroke="#6a48eb" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
  }
};

const STEP_TONES = ['blue', 'green', 'peach', 'lilac', 'pink'] as const;

/** Mini stacked card preview inside the 2-column Topic Grid (Image 4 layout in RankUp light theme). */
const TopicMiniCard: React.FC<{
  card: FlashCardItem;
  status?: CardStatus;
  bookmarked: boolean;
  onClick: () => void;
}> = ({ card, status, bookmarked, onClick }) => (
  <button type="button" className="fc-topic-deck-card" onClick={onClick}>
    <div className="fc-topic-preview-sheet">
      <div className="fc-topic-preview-head">
        <MathText text={card.title} className="fc-topic-preview-title" />
        <MiniConceptSketch cardId={card.id} />
      </div>

      <div className="fc-topic-preview-boxes">
        {card.formulas.slice(0, 3).map((f, idx) => (
          <div
            key={`${card.id}-mini-${idx}`}
            className={`fc-mini-box fc-mini-box--${STEP_TONES[idx % STEP_TONES.length]}`}
          >
            <span className="fc-mini-num">{idx + 1}</span>
            <span className="fc-mini-label">{f.label || 'Formula'}</span>
          </div>
        ))}
      </div>
    </div>

    <div className="fc-topic-deck-foot">
      <MathText text={card.title} className="fc-topic-deck-name" />
      {(status || bookmarked) && (
        <div className="fc-topic-deck-meta">
          {status === 'memorized' && <span className="fc-dot-state fc-dot-state--ok" title="Memorized" />}
          {status === 'revise' && <span className="fc-dot-state fc-dot-state--rev" title="Need Revision" />}
          {bookmarked && <span className="fc-dot-state fc-dot-state--bm" title="Bookmarked" />}
        </div>
      )}
    </div>
  </button>
);

export const FlashCardsPage: React.FC<FlashCardsPageProps> = ({ onBack }) => {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<BookStage>('subjects');
  const [selectedSubject, setSelectedSubject] = useState<FlashBookSubjectMeta>(FLASH_BOOK_SUBJECTS[0]);
  const [selectedUnit, setSelectedUnit] = useState<FlashUnitMeta>(MATH_UNIT_1_FLASHCARDS);

  const [highlightedSubjectId, setHighlightedSubjectId] = useState<FlashSubjectId | null>(null);
  const [highlightedUnitId, setHighlightedUnitId] = useState<string | null>(null);
  const [comingNotice, setComingNotice] = useState<string | null>(null);
  const navTimerRef = useRef<number | null>(null);

  const [cardFilter, setCardFilter] = useState<CardFilter>('all');
  const [activeCardIdx, setActiveCardIdx] = useState<number | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, CardStatus>>(loadStatusMap);
  const [bookmarkIds, setBookmarkIds] = useState<Set<string>>(loadBookmarkIds);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [stage, selectedSubject.id, selectedUnit.id, activeCardIdx]);

  useEffect(() => {
    try {
      localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(statusMap));
    } catch {
      // ignore storage errors
    }
  }, [statusMap]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(Array.from(bookmarkIds)));
    } catch {
      // ignore storage errors
    }
  }, [bookmarkIds]);

  const filteredCards = useMemo(() => {
    const cards = selectedUnit.cards;
    if (cardFilter === 'revise') return cards.filter((c) => statusMap[c.id] === 'revise');
    if (cardFilter === 'memorized') return cards.filter((c) => statusMap[c.id] === 'memorized');
    if (cardFilter === 'bookmarked') return cards.filter((c) => bookmarkIds.has(c.id));
    return cards;
  }, [selectedUnit.cards, cardFilter, statusMap, bookmarkIds]);

  const counts = useMemo(() => {
    const cards = selectedUnit.cards;
    return {
      all: cards.length,
      revise: cards.filter((c) => statusMap[c.id] === 'revise').length,
      memorized: cards.filter((c) => statusMap[c.id] === 'memorized').length,
      bookmarked: cards.filter((c) => bookmarkIds.has(c.id)).length,
    };
  }, [selectedUnit.cards, statusMap, bookmarkIds]);

  const handleHeaderBack = () => {
    if (navTimerRef.current !== null) window.clearTimeout(navTimerRef.current);
    setHighlightedSubjectId(null);
    setHighlightedUnitId(null);
    setComingNotice(null);

    if (stage === 'cards' && activeCardIdx !== null) {
      setActiveCardIdx(null);
      return;
    }
    if (stage === 'cards') {
      setStage('units');
    } else if (stage === 'units') {
      setStage('subjects');
    } else if (onBack) {
      onBack();
    }
  };

  const handleOpenSubject = (subject: FlashBookSubjectMeta) => {
    if (highlightedSubjectId) return;
    setComingNotice(null);
    setHighlightedSubjectId(subject.id);
    navTimerRef.current = window.setTimeout(() => {
      setSelectedSubject(subject);
      setHighlightedSubjectId(null);
      setStage('units');
    }, 300);
  };

  const handleOpenUnit = (unitEntry: FlashBookUnitEntry) => {
    if (highlightedUnitId) return;
    setHighlightedUnitId(unitEntry.id);

    if (!unitEntry.unitData) {
      navTimerRef.current = window.setTimeout(() => {
        setHighlightedUnitId(null);
        setComingNotice(`${unitEntry.title} is coming next — Sets, Relations and Functions is ready.`);
      }, 280);
      return;
    }

    setComingNotice(null);
    navTimerRef.current = window.setTimeout(() => {
      setSelectedUnit(unitEntry.unitData!);
      setCardFilter('all');
      setActiveCardIdx(null);
      setHighlightedUnitId(null);
      setStage('cards');
    }, 420);
  };

  const setCardStatus = (cardId: string, nextStatus: CardStatus) => {
    setStatusMap((prev) => ({ ...prev, [cardId]: nextStatus }));
    if (activeCardIdx !== null && activeCardIdx < filteredCards.length - 1) {
      setActiveCardIdx(activeCardIdx + 1);
    }
  };

  const toggleBookmark = (cardId: string) => {
    setBookmarkIds((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  };

  const activeCard =
    activeCardIdx !== null && filteredCards[activeCardIdx] ? filteredCards[activeCardIdx] : null;

  const headerKicker =
    stage === 'cards'
      ? selectedUnit.title
      : stage === 'units'
        ? selectedSubject.name
        : 'Flash Cards';

  return (
    <div className="gs-viewport">
      <main className="gs-phone-shell fc-phone-shell" aria-label="RankUp Flash Cards Book">
        {/* Sticky Light-Magenta Glass Header (hidden during full-screen Formula Card Reader) */}
        {activeCard === null && (
          <header className="fc-sticky-header">
            <div className="fc-sticky-controls">
              <button
                type="button"
                className="fc-glass-circle"
                onClick={handleHeaderBack}
                aria-label="Go Back"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M15 18L9 12L15 6"
                    stroke="#240f1b"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <div className="fc-header-pill">
                <span className="fc-header-kicker">{headerKicker}</span>
                {stage === 'cards' && (
                  <span className="fc-header-progress">{filteredCards.length} Cards</span>
                )}
              </div>

              {stage === 'units' && onBack && (
                <button
                  type="button"
                  className="fc-quiz-toggle"
                  onClick={onBack}
                  aria-label="Exit to Get Started"
                >
                  Home
                </button>
              )}
            </div>
          </header>
        )}

        <AnimatePresence mode="wait">
          {/* STAGE 1: IMAGE 2 STYLE — THREADED LEAVES WITH CORD THROUGH LEFT EYELETS (ONLY SUBJECT NAMES) */}
          {stage === 'subjects' && (
            <motion.div
              key="book-subjects"
              className="fc-book-stage fc-book-stage--open"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="fc-book-spread-wrap fc-book-spread-wrap--centered">
                <div className="fc-open-book-shell fc-open-book-shell--leaves">
                  <div className="fc-open-pages-stack" aria-hidden="true" />

                  <div className="fc-talapatra-stack-area">
                    <div className="fc-leaf-stack">
                      {/* Left-side braided cord looping directly through the 3 left eyelets */}
                      <svg
                        className="fc-left-cord-svg"
                        viewBox="0 0 64 310"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M28 52 C10 66, 10 132, 30 155 C10 176, 10 242, 28 258 C38 268, 44 282, 36 296"
                          stroke="#c7006d"
                          strokeWidth="4.2"
                          strokeLinecap="round"
                        />
                        <path
                          d="M28 52 C10 66, 10 132, 30 155 C10 176, 10 242, 28 258 C38 268, 44 282, 36 296"
                          stroke="#f7bddd"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeDasharray="4 4"
                        />
                      </svg>

                      {FLASH_BOOK_SUBJECTS.map((subj, idx) => {
                        const isHighlighted = highlightedSubjectId === subj.id;
                        return (
                          <button
                            key={subj.id}
                            type="button"
                            className={`fc-leaf-strip fc-leaf-strip--tilt-${idx} ${
                              isHighlighted ? 'fc-leaf-strip--highlighted' : ''
                            }`}
                            style={{ '--fc-leaf-fill': subj.accentGradient } as React.CSSProperties}
                            onClick={() => handleOpenSubject(subj)}
                          >
                            <span className="fc-leaf-eyelet" aria-hidden="true">
                              <span className="fc-leaf-knot" />
                            </span>
                            <span className="fc-leaf-band-left" aria-hidden="true" />
                            <span className="fc-leaf-name">{subj.name}</span>
                            <span className="fc-leaf-band-right" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 3: IMAGE 3 STYLE — STAGGERED ALTERNATING-TILTED CHAPTER STRIPS */}
          {stage === 'units' && (
            <motion.div
              key={`book-units-${selectedSubject.id}`}
              className="fc-book-stage fc-book-stage--open"
              initial={prefersReduced ? false : { opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="fc-book-spread-wrap">
                <div className="fc-open-book-shell">
                  <div className="fc-open-pages-stack" aria-hidden="true" />

                  <div className="fc-chapter-frame">
                    <div className="fc-chapter-frame-inner">
                      <div className="fc-chapter-top-bar">
                        <span className="fc-chapter-subject-label">{selectedSubject.name}</span>
                      </div>

                      <div className="fc-staggered-chapters">
                        {selectedSubject.units.map((unitEntry, idx) => {
                          const isReady = Boolean(unitEntry.unitData);
                          const isHighlighted = highlightedUnitId === unitEntry.id;
                          const isOtherDisappearing =
                            highlightedUnitId !== null && highlightedUnitId !== unitEntry.id;
                          const isEven = idx % 2 === 0;

                          return (
                            <button
                              key={unitEntry.id}
                              type="button"
                              className={`fc-stagger-strip ${
                                isEven ? 'fc-stagger-strip--left' : 'fc-stagger-strip--right'
                              } ${isReady ? 'fc-stagger-strip--ready' : 'fc-stagger-strip--upcoming'} ${
                                isHighlighted ? 'fc-stagger-strip--highlighted' : ''
                              } ${isOtherDisappearing ? 'fc-stagger-strip--vanish' : ''}`}
                              style={
                                {
                                  '--fc-chap-fill': selectedSubject.accentGradient,
                                } as React.CSSProperties
                              }
                              onClick={() => handleOpenUnit(unitEntry)}
                            >
                              <span className="fc-stagger-dot" aria-hidden="true" />
                              <span className="fc-stagger-title">{unitEntry.title}</span>
                              <span className="fc-stagger-endlines" aria-hidden="true" />
                            </button>
                          );
                        })}
                      </div>

                      {comingNotice && (
                        <div className="fc-coming-toast" role="status">
                          {comingNotice}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* STAGE 4A: IMAGE 4 STYLE — CLEAN 2-COLUMN TOPIC DECK GRID (RANKUP LIGHT THEME) */}
          {stage === 'cards' && activeCard === null && (
            <motion.div
              key={`unit-grid-${selectedUnit.id}`}
              className="fc-book-stage fc-unit-grid-stage"
              initial={prefersReduced ? false : { opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: -20 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="fc-grid-container">
                {/* 4 Clean Status Filter Tiles (Image 4 style) */}
                <div className="fc-stat-tiles">
                  <button
                    type="button"
                    className={`fc-stat-tile ${cardFilter === 'all' ? 'fc-stat-tile--active' : ''}`}
                    onClick={() => setCardFilter('all')}
                  >
                    <span className="fc-stat-tile-title">All Formulae</span>
                    <span className="fc-stat-tile-count">{counts.all} Cards</span>
                  </button>
                  <button
                    type="button"
                    className={`fc-stat-tile ${cardFilter === 'revise' ? 'fc-stat-tile--active' : ''}`}
                    onClick={() => setCardFilter('revise')}
                  >
                    <span className="fc-stat-tile-title">Revise</span>
                    <span className="fc-stat-tile-count">{counts.revise} Cards</span>
                  </button>
                  <button
                    type="button"
                    className={`fc-stat-tile ${cardFilter === 'memorized' ? 'fc-stat-tile--active' : ''}`}
                    onClick={() => setCardFilter('memorized')}
                  >
                    <span className="fc-stat-tile-title">Memorized</span>
                    <span className="fc-stat-tile-count">{counts.memorized} Cards</span>
                  </button>
                  <button
                    type="button"
                    className={`fc-stat-tile ${cardFilter === 'bookmarked' ? 'fc-stat-tile--active' : ''}`}
                    onClick={() => setCardFilter('bookmarked')}
                  >
                    <span className="fc-stat-tile-title">Bookmarks</span>
                    <span className="fc-stat-tile-count">{counts.bookmarked} Cards</span>
                  </button>
                </div>

                {/* 2-Column Stacked Formula Deck Cards */}
                {filteredCards.length === 0 ? (
                  <div className="fc-empty-filter-box">
                    <p>No cards in this filter yet.</p>
                    <button
                      type="button"
                      className="fc-coming-btn"
                      onClick={() => setCardFilter('all')}
                    >
                      Show All Formulae
                    </button>
                  </div>
                ) : (
                  <div className="fc-topic-grid">
                    {filteredCards.map((card, idx) => (
                      <TopicMiniCard
                        key={card.id}
                        card={card}
                        status={statusMap[card.id]}
                        bookmarked={bookmarkIds.has(card.id)}
                        onClick={() => setActiveCardIdx(idx)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STAGE 4B: IMAGE 3 STYLE — CLEAN FULL FORMULA CARD READER */}
          {stage === 'cards' && activeCard !== null && (
            <motion.div
              key={`reader-${activeCard.id}`}
              className="fc-reader-stage"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: 12 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Top Progress Header (Image 3 style) */}
              <div className="fc-reader-top">
                <div className="fc-reader-progress-row">
                  <span className="fc-reader-count-pill">
                    {(activeCardIdx ?? 0) + 1}/{filteredCards.length}
                  </span>

                  <div className="fc-reader-segments" aria-hidden="true">
                    {filteredCards.map((c, idx) => (
                      <span
                        key={c.id}
                        className={`fc-reader-seg ${
                          idx <= (activeCardIdx ?? 0) ? 'fc-reader-seg--active' : ''
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    className="fc-reader-close"
                    onClick={() => setActiveCardIdx(null)}
                    aria-label="Back to all topics"
                  >
                    ✕
                  </button>
                </div>

                <div className="fc-reader-crumb">
                  <span>{selectedUnit.title} • </span>
                  <MathText text={activeCard.title} className="fc-reader-crumb-math" />
                </div>
              </div>

              {/* Clean Handwritten-Style Pastel Formula Sheet Card (Image 3 style in RankUp light theme) */}
              <article className="fc-reader-card">
                <div className="fc-reader-card-head">
                  <h2 className="fc-reader-card-title">
                    <MathText text={activeCard.title} />
                  </h2>
                  <MiniConceptSketch cardId={activeCard.id} />
                </div>

                <div className="fc-reader-steps">
                  {activeCard.formulas.map((f, idx) => {
                    const tone = STEP_TONES[idx % STEP_TONES.length];
                    return (
                      <div key={`${activeCard.id}-step-${idx}`} className="fc-reader-step">
                        <div className="fc-step-head">
                          <span className={`fc-step-num fc-step-num--${tone}`}>{idx + 1}</span>
                          <span className={`fc-step-pill fc-step-pill--${tone}`}>
                            {f.label || 'Formula'}
                          </span>
                        </div>
                        <div className={`fc-step-formula-box fc-step-formula-box--${tone}`}>
                          <MathText text={f.latex} className="fc-step-math" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Clean Yellow "Remember" Box */}
                <div className="fc-remember-box">
                  <span className="fc-remember-badge">Remember</span>
                  <ul className="fc-remember-list">
                    {activeCard.traps.slice(0, 2).map((t, i) => (
                      <li key={`${activeCard.id}-rem-${i}`}>
                        <MathText text={t} />
                      </li>
                    ))}
                    <li>
                      <MathText text={`Ex: ${activeCard.exampleLatex}`} />
                    </li>
                  </ul>
                </div>
              </article>

              {/* Bottom Controls: Prev | Need Revision | Memorize | Bookmark | Next */}
              <div className="fc-reader-bottom-wrap">
                <div className="fc-reader-bottom">
                  <button
                    type="button"
                    disabled={(activeCardIdx ?? 0) === 0}
                    className="fc-nav-mini-btn"
                    onClick={() => setActiveCardIdx((i) => Math.max(0, (i ?? 0) - 1))}
                    aria-label="Previous card"
                  >
                    ←
                  </button>

                  <button
                    type="button"
                    className={`fc-action-pill fc-action-pill--revise ${
                      statusMap[activeCard.id] === 'revise' ? 'fc-action-pill--selected' : ''
                    }`}
                    onClick={() => setCardStatus(activeCard.id, 'revise')}
                  >
                    Need Revision
                  </button>

                  <button
                    type="button"
                    className={`fc-action-pill fc-action-pill--memo ${
                      statusMap[activeCard.id] === 'memorized' ? 'fc-action-pill--selected' : ''
                    }`}
                    onClick={() => setCardStatus(activeCard.id, 'memorized')}
                  >
                    Memorize ✓
                  </button>

                  <button
                    type="button"
                    className={`fc-bookmark-btn ${
                      bookmarkIds.has(activeCard.id) ? 'fc-bookmark-btn--active' : ''
                    }`}
                    onClick={() => toggleBookmark(activeCard.id)}
                    aria-label="Bookmark card"
                    aria-pressed={bookmarkIds.has(activeCard.id)}
                  >
                    ★
                  </button>

                  <button
                    type="button"
                    disabled={(activeCardIdx ?? 0) >= filteredCards.length - 1}
                    className="fc-nav-mini-btn"
                    onClick={() =>
                      setActiveCardIdx((i) => Math.min(filteredCards.length - 1, (i ?? 0) + 1))
                    }
                    aria-label="Next card"
                  >
                    →
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
