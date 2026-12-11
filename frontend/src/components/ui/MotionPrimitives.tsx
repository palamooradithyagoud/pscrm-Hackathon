import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Glyph } from './Glyph';
import { TargetBoardIcon } from './Icons';

export const LEROVA_SPRING = { bounce: 0.12, delay: 0, duration: 0.55, type: 'spring' as const };
export const LEROVA_EASE = [0.22, 1, 0.36, 1] as const;
const SCROLL_SPRING = { stiffness: 90, damping: 24, mass: 0.7 };

export const Logo: React.FC<{
  variant?: 'dark' | 'light' | 'large';
  href?: string;
  onClick?: () => void;
}> = ({ variant = 'dark', href = '#top', onClick }) => {
  const isLarge = variant === 'large';
  const isLight = variant === 'light';

  return (
    <a
      href={href}
      onClick={onClick}
      className={`lerova-logo ${isLarge ? 'lerova-logo--large' : ''}`}
      aria-label="RankUp Home"
    >
      <TargetBoardIcon
        size={isLarge ? 42 : 24}
        ringColor={isLight ? 'var(--token-surface-white)' : 'var(--token-ink)'}
        bullseyeColor="var(--token-accent-magenta)"
        knockoutColor={isLight ? 'var(--token-ink)' : 'var(--token-surface-white)'}
        className="lerova-logo-svg"
      />
      <span
        className="lerova-logo-wordmark"
        style={{
          color: isLight ? 'var(--token-surface-white)' : 'var(--token-ink)',
        }}
      >
        RankUp
      </span>
    </a>
  );
};

interface RollButtonProps {
  label: string;
  variant?: 'dark' | 'white' | 'glass' | 'outline' | 'soft';
  href?: string;
  fullWidth?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

export const RollButton: React.FC<RollButtonProps> = ({
  label,
  variant = 'dark',
  href,
  fullWidth = false,
  className,
  onClick,
}) => {
  const cls = [
    'lerova-btn',
    `lerova-btn--${variant}`,
    fullWidth ? 'lerova-btn--full' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const content = (
    <span className="lerova-btn-roll preset-button">
      <span className="lerova-btn-track">
        <span className="lerova-btn-label">{label}</span>
        <span className="lerova-btn-label" aria-hidden="true">
          {label}
        </span>
      </span>
    </span>
  );

  if (href) {
    return (
      <a href={href} onClick={onClick} className={cls}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  );
};

export const Eyebrow: React.FC<{
  label: string;
  variant?: 'light' | 'dark';
}> = ({ label, variant = 'light' }) => {
  const isDark = variant === 'dark';
  return (
    <div className="eyebrow">
      <div className="eyebrow-spark">
        <Glyph
          shape="spark"
          color={isDark ? 'rgb(255, 255, 255)' : 'rgb(255, 90, 43)'}
          spin={8}
          weight={6}
          hoverSpin
        />
      </div>
      <p
        className="preset-eyebrow"
        style={{
          color: isDark ? 'var(--token-surface-white)' : 'var(--token-ink)',
        }}
      >
        {label}
      </p>
    </div>
  );
};

export const Chip: React.FC<{
  label: string;
  variant?: 'fog' | 'white';
}> = ({ label, variant = 'fog' }) => (
  <div className={`chip chip--${variant}`}>
    <span className="preset-tag" style={{ color: variant === 'white' ? 'var(--token-ink)' : 'var(--token-muted-slate)' }}>
      {label}
    </span>
  </div>
);

export const Counter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
}> = ({
  value,
  suffix = '',
  prefix = '',
  decimals = 0,
  duration = 1.8,
  className,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;
    const ctrl = animate(0, value, {
      duration,
      ease: LEROVA_EASE,
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => ctrl.stop();
  }, [inView, value, duration, prefersReduced]);

  return (
    <span
      ref={ref}
      className={className}
      style={{
        display: 'inline-block',
        whiteSpace: 'nowrap',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
};

export const BlurCharacters: React.FC<{
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p';
  startDelay?: number;
}> = ({ text, className, as = 'h1', startDelay = 0.03 }) => {
  const prefersReduced = useReducedMotion();
  const Tag = motion[as];

  if (prefersReduced) {
    const Plain = as;
    return <Plain className={className}>{text}</Plain>;
  }

  const words = text.split(' ');
  let charOffset = 0;

  return (
    <Tag className={className} aria-label={text}>
      {words.map((word, wIdx) => {
        const start = charOffset;
        charOffset += word.length + 1;
        return (
          <React.Fragment key={wIdx}>
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
              {Array.from(word).map((char, cIdx) => (
                <motion.span
                  key={cIdx}
                  style={{ display: 'inline-block' }}
                  initial={{ filter: 'blur(8px)', opacity: 0.001, y: 40 }}
                  animate={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
                  transition={{
                    type: 'spring',
                    bounce: 0,
                    duration: 0.9,
                    delay: 0.05 + (start + cIdx) * startDelay,
                  }}
                >
                  {char}
                </motion.span>
              ))}
            </span>
            {wIdx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        );
      })}
    </Tag>
  );
};

export const BlurWords: React.FC<{
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'p';
  trigger?: 'mount' | 'inView';
  stagger?: number;
  yOffset?: number;
}> = ({
  text,
  className,
  as = 'h2',
  trigger = 'mount',
  stagger = 0.09,
  yOffset = 30,
}) => {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');
  const Tag = motion[as];

  if (prefersReduced) {
    const Plain = as;
    return <Plain className={className}>{text}</Plain>;
  }

  return (
    <Tag className={className}>
      {words.map((word, idx) => (
        <React.Fragment key={idx}>
          <motion.span
            style={{ display: 'inline-block' }}
            initial={{ filter: 'blur(8px)', opacity: 0.001, y: yOffset }}
            {...(trigger === 'mount'
              ? { animate: { filter: 'blur(0px)', opacity: 1, y: 0 } }
              : {
                  whileInView: { filter: 'blur(0px)', opacity: 1, y: 0 },
                  viewport: { once: true, amount: 0.2 },
                })}
            transition={{
              type: 'spring',
              bounce: 0,
              duration: 0.9,
              delay: 0.05 + idx * stagger,
            }}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </Tag>
  );
};

export const TwoToneEditorialHeading: React.FC<{
  lead: string;
  muted: string;
  className?: string;
}> = ({ lead, muted, className = '' }) => {
  const prefersReduced = useReducedMotion();
  const leadWords = lead.trim().split(' ');
  const mutedWords = muted.trim().split(' ');

  if (prefersReduced) {
    return (
      <h2 className={`preset-editorial ${className}`} style={{ color: '#8E8E93' }}>
        <span style={{ color: '#171717' }}>{lead}</span>
        {muted}
      </h2>
    );
  }

  let wordIdx = 0;
  const renderWords = (words: string[], color: string) =>
    words.map((w, i) => {
      const idx = wordIdx++;
      return (
        <React.Fragment key={`${color}-${i}`}>
          <motion.span
            style={{ display: 'inline-block', color }}
            initial={{ filter: 'blur(8px)', opacity: 0.001, y: 22 }}
            whileInView={{ filter: 'blur(0px)', opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              type: 'spring',
              bounce: 0,
              duration: 0.85,
              delay: Math.min(idx * 0.032, 0.75),
            }}
          >
            {w}
          </motion.span>
          {' '}
        </React.Fragment>
      );
    });

  return (
    <h2 className={`preset-editorial ${className}`}>
      {renderWords(leadWords, '#171717')}
      {renderWords(mutedWords, '#8E8E93')}
    </h2>
  );
};

export const ScrollRevealItem: React.FC<{
  children: React.ReactNode;
  offsetY?: number;
  className?: string;
  delay?: number;
}> = ({ children, offsetY = 40, className, delay = 0 }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: offsetY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.9, delay, ease: LEROVA_EASE }}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedRule: React.FC<{ className?: string }> = ({ className = 'how-rule' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 1', 'start 0.6'],
  });
  const scaleX = useSpring(scrollYProgress, SCROLL_SPRING);

  return (
    <motion.div
      ref={ref}
      className={className}
      style={prefersReduced ? undefined : { scaleX, transformOrigin: '0% 50%' }}
    />
  );
};

export const ClipExpandReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 1', 'start 0.5'],
  });
  const smooth = useSpring(scrollYProgress, SCROLL_SPRING);
  const clipPath = useTransform(
    smooth,
    [0, 1],
    ['inset(10% 8% 10% 8% round 28px)', 'inset(0% 0% 0% 0% round 28px)'],
  );

  return (
    <motion.div
      ref={ref}
      className={className}
      style={prefersReduced ? undefined : { clipPath, willChange: 'clip-path' }}
    >
      {children}
    </motion.div>
  );
};
