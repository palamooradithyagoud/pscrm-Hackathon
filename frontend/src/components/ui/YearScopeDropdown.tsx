import React, { useEffect, useRef, useState } from 'react';

export interface YearScopeOption {
  value: string;
  label: string;
}

interface YearScopeDropdownProps {
  value: string;
  options: YearScopeOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
}

/**
 * Borderless text-chevron trigger with a flat radio-option popover menu.
 */
export const YearScopeDropdown: React.FC<YearScopeDropdownProps> = ({
  value,
  options,
  onChange,
  ariaLabel = 'Filter progress by year',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeOption = options.find((opt) => opt.value === value) ?? options[0];

  return (
    <div ref={rootRef} className="jm-yd-root">
      <button
        type="button"
        className="jm-yd-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span>{activeOption?.label ?? 'All PYQ'}</span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          className={`jm-yd-chevron ${open ? 'jm-yd-chevron--open' : ''}`}
          aria-hidden="true"
        >
          <path
            d="M6 9L12 15L18 9"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div className="jm-yd-menu" role="listbox" aria-label="Years">
          <div className="jm-yd-menu-title">Years</div>
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={`jm-yd-option ${selected ? 'jm-yd-option--selected' : ''}`}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span
                  className={`jm-yd-radio ${selected ? 'jm-yd-radio--checked' : ''}`}
                  aria-hidden="true"
                >
                  {selected && <span className="jm-yd-radio-dot" />}
                </span>
                <span className="jm-yd-option-label">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
