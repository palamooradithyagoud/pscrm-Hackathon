import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FAQ_DATA } from '../../data/rankupData';
import { PlusIcon } from '../ui/Icons';
import { BlurWords, LEROVA_SPRING, ScrollRevealItem } from '../ui/MotionPrimitives';

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section id="faq" className="section-container faq-section">
      <div className="faq-column">
        <div className="faq-header">
          <BlurWords
            text={FAQ_DATA.heading}
            as="h2"
            className="preset-h2-section"
            trigger="inView"
            stagger={0.045}
            yOffset={22}
          />
          <ScrollRevealItem offsetY={18} delay={0.12}>
            <p className="preset-body-lg">{FAQ_DATA.subtitle}</p>
          </ScrollRevealItem>
        </div>

        <div className="faq-list">
          {FAQ_DATA.items.map((item) => {
            const isOpen = openId === item.id;
            return (
              <ScrollRevealItem key={item.id} offsetY={20}>
                <div
                  className={`faq-item ${isOpen ? 'faq-item--open' : ''}`}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isOpen}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setOpenId(isOpen ? null : item.id);
                    }
                  }}
                >
                  <div className="faq-question-row">
                    <h3 className="preset-h3-card faq-question-text">{item.question}</h3>
                    <div className="faq-toggle-circle">
                      <motion.span
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={LEROVA_SPRING}
                      >
                        <PlusIcon size={14} color="currentColor" />
                      </motion.span>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={LEROVA_SPRING}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="faq-answer-inner">
                          <p className="preset-body-md">{item.answer}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </ScrollRevealItem>
            );
          })}
        </div>
      </div>
    </section>
  );
};
