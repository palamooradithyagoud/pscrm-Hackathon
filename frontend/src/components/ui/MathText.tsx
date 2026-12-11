import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    renderMathInElement?: (
      element: HTMLElement,
      options?: {
        delimiters: Array<{ left: string; right: string; display: boolean }>;
        throwOnError?: boolean;
      },
    ) => void;
  }
}

interface MathTextProps {
  text: string;
  className?: string;
}

/** Renders LaTeX math expressions inside prose using KaTeX auto-render. */
export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const renderMath = () => {
      el.textContent = text;
      if (window.renderMathInElement) {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true },
          ],
          throwOnError: false,
        });
      }
    };

    renderMath();
    if (!window.renderMathInElement) {
      window.addEventListener('load', renderMath, { once: true });
      return () => window.removeEventListener('load', renderMath);
    }
  }, [text]);

  return <div ref={ref} className={className} />;
};
