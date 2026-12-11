import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type GlyphShape =
  | 'burst'
  | 'asterisk'
  | 'sun'
  | 'spark'
  | 'bloom'
  | 'orbit'
  | 'grid'
  | 'wave';

interface GlyphProps {
  shape?: GlyphShape;
  color?: string;
  weight?: number;
  spin?: number;
  hoverSpin?: boolean;
  hovered?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const polarPoint = (angleDeg: number, radius: number): [number, number] => [
  50 + Math.cos((angleDeg * Math.PI) / 180) * radius,
  50 + Math.sin((angleDeg * Math.PI) / 180) * radius,
];

const radialSpokes = (count: number, innerR: number, outerR: number, offset = 0) =>
  Array.from({ length: count }, (_, i) => {
    const deg = (360 / count) * i + offset;
    const [x1, y1] = polarPoint(deg, innerR);
    const [x2, y2] = polarPoint(deg, outerR);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }).join('');

export const Glyph: React.FC<GlyphProps> = ({
  shape = 'burst',
  color = '#171717',
  weight = 6,
  spin = 24,
  hoverSpin = true,
  hovered: externalHovered,
  className,
  style,
}) => {
  const prefersReduced = useReducedMotion();
  const [internalHovered, setInternalHovered] = useState(false);
  const isHovered = externalHovered ?? internalHovered;

  const strokeProps = {
    stroke: color,
    strokeWidth: weight,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  let inner: React.ReactNode = null;
  if (shape === 'burst') {
    inner = (
      <>
        <path d={radialSpokes(8, 22, 44)} {...strokeProps} />
        {Array.from({ length: 8 }, (_, i) => {
          const deg = 45 * i;
          const [tipX, tipY] = polarPoint(deg, 44);
          const [lX, lY] = polarPoint(deg - 14, 34);
          const [rX, rY] = polarPoint(deg + 14, 34);
          return (
            <path
              key={i}
              d={`M${lX} ${lY}L${tipX} ${tipY}L${rX} ${rY}`}
              {...strokeProps}
            />
          );
        })}
      </>
    );
  } else if (shape === 'asterisk') {
    inner = <path d={radialSpokes(6, 0, 44, 30)} {...strokeProps} />;
  } else if (shape === 'sun') {
    inner = (
      <>
        <circle cx={50} cy={50} r={13} fill={color} />
        <path d={radialSpokes(20, 20, 44)} {...strokeProps} strokeWidth={weight * 0.7} />
      </>
    );
  } else if (shape === 'spark') {
    inner = (
      <path
        d="M50 4C53 34 66 47 96 50C66 53 53 66 50 96C47 66 34 53 4 50C34 47 47 34 50 4Z"
        fill={color}
      />
    );
  } else if (shape === 'bloom') {
    inner = (
      <>
        {Array.from({ length: 6 }, (_, i) => {
          const [cx, cy] = polarPoint(60 * i, 26);
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={17}
              {...strokeProps}
              strokeWidth={weight * 0.75}
            />
          );
        })}
      </>
    );
  } else if (shape === 'orbit') {
    inner = (
      <>
        <circle cx={50} cy={50} r={10} fill={color} />
        <ellipse cx={50} cy={50} rx={44} ry={18} {...strokeProps} strokeWidth={weight * 0.7} />
        <ellipse
          cx={50}
          cy={50}
          rx={44}
          ry={18}
          transform="rotate(60 50 50)"
          {...strokeProps}
          strokeWidth={weight * 0.7}
        />
        <ellipse
          cx={50}
          cy={50}
          rx={44}
          ry={18}
          transform="rotate(120 50 50)"
          {...strokeProps}
          strokeWidth={weight * 0.7}
        />
      </>
    );
  } else if (shape === 'grid') {
    inner = (
      <>
        {[22, 50, 78].map((x) =>
          [22, 50, 78].map((y) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={(x + y) % 56 === 0 ? 9 : 6}
              fill={color}
            />
          )),
        )}
      </>
    );
  } else {
    inner = (
      <>
        {[30, 50, 70].map((y) => (
          <path
            key={y}
            d={`M8 ${y}C22 ${y - 16} 36 ${y + 16} 50 ${y}S78 ${y - 16} 92 ${y}`}
            {...strokeProps}
          />
        ))}
      </>
    );
  }

  const shouldSpin = !prefersReduced && spin > 0 && shape !== 'wave' && shape !== 'grid';

  return (
    <div
      className={className}
      style={{ width: '100%', height: '100%', ...style }}
      onMouseEnter={() => setInternalHovered(true)}
      onMouseLeave={() => setInternalHovered(false)}
    >
      <motion.svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        style={{ display: 'block', overflow: 'visible' }}
        animate={shouldSpin ? { rotate: 360 } : { rotate: 0 }}
        transition={
          shouldSpin
            ? {
                duration: isHovered && hoverSpin ? Math.max(2, spin / 5) : spin,
                ease: 'linear',
                repeat: Infinity,
              }
            : { duration: 0 }
        }
        aria-hidden="true"
      >
        {inner}
      </motion.svg>
    </div>
  );
};
