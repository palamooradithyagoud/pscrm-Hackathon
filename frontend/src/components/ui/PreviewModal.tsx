import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArticleItem, CourseItem } from '../../data/rankupData';
import { ClockIcon, PlusIcon, StackIcon, StarIcon } from './Icons';
import { Chip, LEROVA_SPRING, RollButton } from './MotionPrimitives';

type PreviewPayload =
  | { kind: 'course'; item: CourseItem }
  | { kind: 'article'; item: ArticleItem }
  | null;

interface PreviewModalProps {
  payload: PreviewPayload;
  onClose: () => void;
}

export const PreviewModal: React.FC<PreviewModalProps> = ({ payload, onClose }) => {
  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  return (
    <AnimatePresence>
      {payload && (
        <motion.div
          className="preview-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="preview-dialog"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={LEROVA_SPRING}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div style={{ position: 'relative', height: 240, width: '100%' }}>
              <img
                src={payload.item.image}
                alt={payload.item.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <button
                type="button"
                aria-label="Close preview"
                onClick={onClose}
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  width: 36,
                  height: 36,
                  borderRadius: '100px',
                  backgroundColor: 'var(--token-surface-white)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                }}
              >
                <span style={{ display: 'inline-flex', transform: 'rotate(45deg)' }}>
                  <PlusIcon size={16} color="#171717" />
                </span>
              </button>
            </div>

            <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {payload.kind === 'course' ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <Chip label={payload.item.badge} variant="fog" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <StarIcon size={15} color="#f5b93a" />
                      <span className="preset-button" style={{ color: 'var(--token-ink)' }}>
                        {payload.item.rating}
                      </span>
                    </div>
                  </div>
                  <h3 className="preset-h3-large">{payload.item.title}</h3>
                  <p className="preset-body-sm">
                    {payload.item.category} · {payload.item.price}
                  </p>
                  <p className="preset-body-md">{payload.item.description}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 20, paddingTop: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} className="preset-body-sm">
                      <StackIcon size={16} color="#5f5f66" />
                      {payload.item.lessons}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }} className="preset-body-sm">
                      <ClockIcon size={16} color="#5f5f66" />
                      {payload.item.duration}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="preset-eyebrow" style={{ color: 'var(--token-muted-slate)' }}>
                    {payload.item.category} · {payload.item.readingTime}
                  </div>
                  <h3 className="preset-h3-large">{payload.item.title}</h3>
                  <p className="preset-body-md">{payload.item.excerpt}</p>
                </>
              )}

              <div style={{ paddingTop: 8 }}>
                <RollButton label="Close Preview" variant="dark" onClick={onClose} fullWidth />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
