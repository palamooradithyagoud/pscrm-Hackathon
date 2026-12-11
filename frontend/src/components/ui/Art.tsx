import React from 'react';
import { motion, useReducedMotion, type TargetAndTransition, type Transition } from 'framer-motion';

export type ArtKind =
  | 'cap'
  | 'book'
  | 'bulb'
  | 'chart'
  | 'clock'
  | 'chat'
  | 'blocks'
  | 'pencil'
  | 'laptop'
  | 'medal';

interface ArtProps {
  kind?: ArtKind;
  ink?: string;
  accent?: string;
  tintA?: string;
  tintB?: string;
  tintC?: string;
  paper?: string;
  animate?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const mirrorTransition = (duration: number, delay = 0) => ({
  duration,
  ease: 'easeInOut' as const,
  repeat: Infinity,
  repeatType: 'mirror' as const,
  delay,
});

export const Art: React.FC<ArtProps> = ({
  kind = 'cap',
  ink = '#171717',
  accent = '#FF5A2B',
  tintA = '#CFCBFA',
  tintB = '#BFE9D2',
  tintC = '#FFE08A',
  paper = '#FFFFFF',
  animate = true,
  className,
  style,
}) => {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animate && !prefersReduced;

  const baseStroke = {
    stroke: ink,
    strokeWidth: 3,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };

  const anim = (
    target: TargetAndTransition,
    transition: Transition
  ): { animate?: TargetAndTransition; transition?: Transition } =>
    shouldAnimate ? { animate: target, transition } : {};

  let svgContent: React.ReactNode = null;

  if (kind === 'cap') {
    svgContent = (
      <>
        <motion.g {...anim({ y: [-4, 4] }, mirrorTransition(3))}>
          <path d="M56 104v30c0 16 88 16 88 0v-30" fill={tintA} {...baseStroke} />
          <path d="M100 52l84 34-84 36-84-36z" fill={ink} {...baseStroke} />
          <motion.g
            style={{ transformOrigin: '184px 86px' }}
            {...anim({ rotate: [-9, 9] }, mirrorTransition(1.8))}
          >
            <path d="M184 86v44" {...baseStroke} fill="none" />
            <circle cx={184} cy={138} r={9} fill={accent} {...baseStroke} />
          </motion.g>
        </motion.g>
        <motion.path
          d="M34 44l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"
          fill={tintC}
          {...baseStroke}
          strokeWidth={2.4}
          style={{ transformOrigin: '34px 58px' }}
          {...anim({ scale: [0.7, 1.15], rotate: [0, 40] }, mirrorTransition(2.2))}
        />
        <circle cx={164} cy={170} r={7} fill={tintB} {...baseStroke} />
      </>
    );
  } else if (kind === 'chat') {
    svgContent = (
      <>
        <motion.g {...anim({ y: [-4, 3] }, mirrorTransition(2.8))}>
          <path
            d="M28 44h96a14 14 0 0 1 14 14v40a14 14 0 0 1-14 14H70l-24 20v-20H28a14 14 0 0 1-14-14V58a14 14 0 0 1 14-14z"
            fill={tintA}
            {...baseStroke}
          />
          {[46, 76, 106].map((cx, i) => (
            <motion.circle
              key={cx}
              cx={cx}
              cy={78}
              r={6}
              fill={ink}
              {...anim({ y: [0, -7] }, mirrorTransition(0.6, i * 0.15))}
            />
          ))}
        </motion.g>
        <motion.g {...anim({ y: [4, -3] }, mirrorTransition(3.1))}>
          <path
            d="M92 108h80a14 14 0 0 1 14 14v30a14 14 0 0 1-14 14h-14v18l-22-18H92a14 14 0 0 1-14-14v-30a14 14 0 0 1 14-14z"
            fill={ink}
            {...baseStroke}
          />
          <path
            d="M100 130h52M100 146h34"
            stroke={paper}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </motion.g>
      </>
    );
  } else if (kind === 'clock') {
    svgContent = (
      <>
        <rect x={36} y={36} width={128} height={132} rx={22} fill={tintB} {...baseStroke} />
        <path d="M66 26v20M134 26v20" {...baseStroke} />
        <circle cx={100} cy={108} r={42} fill={paper} {...baseStroke} />
        <motion.path
          d="M100 108V80"
          {...baseStroke}
          style={{ transformOrigin: '100px 108px' }}
          {...(shouldAnimate
            ? { animate: { rotate: 360 }, transition: { duration: 6, ease: 'linear', repeat: Infinity } }
            : {})}
        />
        <motion.path
          d="M100 108h20"
          {...baseStroke}
          stroke={accent}
          style={{ transformOrigin: '100px 108px' }}
          {...(shouldAnimate
            ? { animate: { rotate: 360 }, transition: { duration: 3, ease: 'linear', repeat: Infinity } }
            : {})}
        />
        <circle cx={100} cy={108} r={5} fill={ink} />
      </>
    );
  } else if (kind === 'blocks') {
    svgContent = (
      <>
        <ellipse cx={100} cy={178} rx={66} ry={6} fill={ink} opacity={0.08} />
        <rect x={42} y={112} width={62} height={62} rx={12} fill={tintA} {...baseStroke} />
        <motion.circle
          cx={138}
          cy={142}
          r={32}
          fill={accent}
          {...baseStroke}
          {...anim({ y: [0, -14] }, mirrorTransition(0.9))}
        />
        <motion.path
          d="M74 34l40 70H34z"
          fill={tintB}
          {...baseStroke}
          style={{ transformOrigin: '74px 80px' }}
          {...anim({ rotate: [-6, 6], y: [0, -6] }, mirrorTransition(2.2))}
        />
        <motion.rect
          x={132}
          y={40}
          width={34}
          height={34}
          rx={8}
          fill={tintC}
          {...baseStroke}
          style={{ transformOrigin: '149px 57px' }}
          {...anim({ rotate: [0, 90] }, mirrorTransition(2.6))}
        />
      </>
    );
  } else if (kind === 'chart') {
    const bars: [number, number, string][] = [
      [40, 44, tintB],
      [76, 70, tintA],
      [112, 98, tintC],
      [148, 128, accent],
    ];
    svgContent = (
      <>
        <path d="M28 168h148" {...baseStroke} />
        {bars.map(([x, h, fill], i) => (
          <motion.rect
            key={x}
            x={x}
            y={166 - h}
            width={26}
            height={h}
            rx={7}
            fill={fill}
            {...baseStroke}
            style={{ transformOrigin: `${x + 13}px 166px` }}
            {...anim({ scaleY: [0.55, 1] }, mirrorTransition(1.8, i * 0.2))}
          />
        ))}
        <motion.path
          d="M36 104l34-22 34 8 52-44"
          {...baseStroke}
          fill="none"
          {...anim({ pathLength: [0.2, 1] }, mirrorTransition(2.4))}
        />
        <path d="M140 44l18 2-4 18" {...baseStroke} fill="none" />
      </>
    );
  }

  return (
    <div className={className} style={{ width: '100%', height: '100%', ...style }}>
      <svg
        viewBox="0 0 200 200"
        width="100%"
        height="100%"
        style={{ display: 'block', overflow: 'visible' }}
        aria-hidden="true"
      >
        {svgContent}
      </svg>
    </div>
  );
};
