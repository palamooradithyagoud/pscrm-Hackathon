import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { NAV_LINKS } from '../../data/rankupData';
import { PlusIcon } from '../ui/Icons';
import { LEROVA_EASE, Logo, RollButton } from '../ui/MotionPrimitives';

interface NavbarProps {
  onGetStarted?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onGetStarted }) => {
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState('#top');
  const [getStartedFilled, setGetStartedFilled] = useState(false);
  const lastYRef = useRef(0);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  const handleGetStartedClick = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    closeMobile = false,
  ) => {
    if (!onGetStarted || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      if (closeMobile) {
        setMobileOpen(false);
      }
      return;
    }

    e.preventDefault();
    if (getStartedFilled) {
      return;
    }

    setGetStartedFilled(true);
    navTimerRef.current = window.setTimeout(() => {
      if (closeMobile) {
        setMobileOpen(false);
      }
      onGetStarted();
    }, 380);
  };

  const getStartedBtnClass = `nav-get-started-btn ${
    getStartedFilled ? 'nav-get-started-btn--filled' : ''
  }`;

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const delta = latest - lastYRef.current;
    if (Math.abs(delta) >= 6) {
      setHidden(delta > 0 && latest > 320 && !mobileOpen);
      lastYRef.current = latest;
    }
  });

  useEffect(() => {
    const sectionMap: Array<{ id: string; href: string }> = [
      { id: 'why', href: '#why' },
      { id: 'categories', href: '#why' },
      { id: 'featured', href: '#featured' },
      { id: 'how-it-works', href: '#featured' },
      { id: 'experience', href: '#featured' },
      { id: 'stories', href: '#featured' },
      { id: 'faq', href: '#newsletter' },
      { id: 'newsletter', href: '#newsletter' },
    ];
    const handleScroll = () => {
      if (window.scrollY < 260) {
        setActiveHref('#top');
        return;
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 80
      ) {
        setActiveHref('#newsletter');
        return;
      }
      for (const entry of [...sectionMap].reverse()) {
        const el = document.getElementById(entry.id);
        if (el && el.getBoundingClientRect().top <= 220) {
          setActiveHref(entry.href);
          return;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header
      className="nav-fixed-wrapper"
      animate={{ y: hidden ? '-140%' : '0%' }}
      transition={{ duration: 0.5, ease: LEROVA_EASE }}
    >
      {/* Desktop Navigation */}
      <nav className="nav-desktop" aria-label="Primary navigation">
        <div className="nav-desktop-bar">
          <div className="nav-side-left">
            <div className="nav-logo-tab">
              <Logo variant="dark" href="#top" />
            </div>
          </div>

          <div className="nav-links-tab">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setActiveHref(item.href)}
                className={`nav-link-item ${activeHref === item.href ? 'nav-link-item--active' : ''}`}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="nav-side-right">
            <div className="nav-action-tab">
              <RollButton
                label="Get Started"
                variant="dark"
                href="/get-started"
                className={getStartedBtnClass}
                onClick={(e) => handleGetStartedClick(e)}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Tablet / Mobile Navigation */}
      <nav className="nav-mobile" aria-label="Mobile navigation">
        <div className="nav-mobile-bar">
          <div className="nav-mobile-top">
            <Logo
              variant="dark"
              href="#top"
              onClick={() => setMobileOpen(false)}
            />
            <button
              type="button"
              aria-label={mobileOpen ? 'Close menu' : 'Menu'}
              aria-expanded={mobileOpen}
              className="nav-menu-toggle"
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="preset-button" style={{ color: 'var(--token-surface-white)' }}>
                {mobileOpen ? 'Close' : 'Menu'}
              </span>
              <motion.span
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                animate={{ rotate: mobileOpen ? 45 : 0 }}
                transition={{ type: 'spring', bounce: 0.12, duration: 0.55 }}
              >
                <PlusIcon size={13} color="#ffffff" />
              </motion.span>
            </button>
          </div>

          <AnimatePresence initial={false}>
            {mobileOpen && (
              <motion.div
                className="nav-mobile-drawer"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', bounce: 0.05, duration: 0.55 }}
              >
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="nav-mobile-row"
                    onClick={() => {
                      setActiveHref(item.href);
                      setMobileOpen(false);
                    }}
                  >
                    <span
                      className={`nav-mobile-link ${activeHref === item.href ? 'nav-mobile-link--active' : ''}`}
                    >
                      {item.label}
                    </span>
                    <span className="preset-tag">{item.num}</span>
                  </a>
                ))}
                <div className="nav-mobile-cta">
                  <RollButton
                    label="Get Started"
                    variant="dark"
                    href="/get-started"
                    fullWidth
                    className={getStartedBtnClass}
                    onClick={(e) => handleGetStartedClick(e, true)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>
    </motion.header>
  );
};
