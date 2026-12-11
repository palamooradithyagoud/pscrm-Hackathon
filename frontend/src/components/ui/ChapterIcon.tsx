import React from 'react';
import { HubSubjectTarget } from './JeeMainHubOverview';

type ChapterIconKind =
  | 'integral'
  | 'calculus'
  | 'matrix'
  | 'cube'
  | 'vector'
  | 'conic'
  | 'triangle'
  | 'sequence'
  | 'stats'
  | 'function'
  | 'complex'
  | 'atom'
  | 'magnet'
  | 'bolt'
  | 'optics'
  | 'wave'
  | 'orbit'
  | 'motion'
  | 'thermo'
  | 'fluid'
  | 'chip'
  | 'ruler'
  | 'ring'
  | 'flask'
  | 'lattice'
  | 'battery';

const KEYWORD_RULES: Array<[RegExp, ChapterIconKind]> = [
  [/integral|integration/, 'integral'],
  [/differential|derivative|continuity|limit/, 'calculus'],
  [/matrix|matrices|determinant/, 'matrix'],
  [/\b3d\b|three dimension/, 'cube'],
  [/vector/, 'vector'],
  [/conic|circle|straight line|parabola|ellipse|hyperbola/, 'conic'],
  [/trigonometr|triangle/, 'triangle'],
  [/sequence|series|binomial|permutation|combination/, 'sequence'],
  [/probabilit|statistic/, 'stats'],
  [/complex/, 'complex'],
  [/function|relation|sets|logarithm|quadratic/, 'function'],
  [/magnet|emi/, 'magnet'],
  [/electrostatic|capacitance|current|alternating/, 'bolt'],
  [/optic|\bem wave|electromagnetic/, 'optics'],
  [/oscillation|wave/, 'wave'],
  [/gravitation/, 'orbit'],
  [/motion|projectile|newton|collision|rigid body|work power|mechanics|centre of mass|center of mass/, 'motion'],
  [/thermo|thermal|\bheat\b|kinetic theory|ideal gas/, 'thermo'],
  [/fluid|solid|surface/, 'fluid'],
  [/semiconductor|electronic/, 'chip'],
  [/unit|dimension|error/, 'ruler'],
  [/atomic|modern physics|nuclear|dual nature|photoelectric/, 'atom'],
  [/alcohol|phenol|ether|amine|halo|halogen|iupac|isomer|organic/, 'ring'],
  [/electrochemistry|redox/, 'battery'],
  [/coordination|block|periodic|bonding|hydrogen|inorganic/, 'lattice'],
  [/equilibrium|kinetic|concept|equivalent|salt|chemistry/, 'flask'],
];

function resolveIconKind(title: string, subject: HubSubjectTarget): ChapterIconKind {
  const lower = title.toLowerCase();
  for (const [pattern, kind] of KEYWORD_RULES) {
    if (pattern.test(lower)) return kind;
  }
  if (subject === 'Mathematics') return 'function';
  if (subject === 'Chemistry') return 'flask';
  return 'atom';
}

interface ChapterIconProps {
  title: string;
  subject: HubSubjectTarget;
  color: string;
  size?: number;
}

/**
 * Render a concise vector icon matched to the JEE Main chapter topic.
 */
export const ChapterIcon: React.FC<ChapterIconProps> = ({
  title,
  subject,
  color,
  size = 18,
}) => {
  const kind = resolveIconKind(title, subject);

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {kind === 'integral' && (
        <>
          <path
            d="M15.5 4.5C13.8 3.8 12.6 4.9 12.3 7.2L10.7 16.8C10.4 19.1 9.2 20.2 7.5 19.5"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path d="M5 17H19" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </>
      )}
      {kind === 'calculus' && (
        <>
          <path
            d="M4 18C7.5 18 9 7 13 7C16 7 17.5 13 20 13"
            stroke={color}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path d="M6 11L17 4.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
        </>
      )}
      {kind === 'matrix' && (
        <>
          <path d="M7.5 4.5H5V19.5H7.5M16.5 4.5H19V19.5H16.5" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.5" cy="9.5" r="1.2" fill={color} />
          <circle cx="14.5" cy="9.5" r="1.2" fill={color} />
          <circle cx="9.5" cy="14.5" r="1.2" fill={color} />
          <circle cx="14.5" cy="14.5" r="1.2" fill={color} />
        </>
      )}
      {kind === 'cube' && (
        <>
          <path d="M12 3.5L19.5 7.8V16.2L12 20.5L4.5 16.2V7.8L12 3.5Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 12L19.5 7.8M12 12L4.5 7.8M12 12V20.5" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
      {kind === 'vector' && (
        <>
          <path d="M5 18L18.5 5.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M12.5 5.5H18.5V11.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="5" cy="18" r="1.6" fill={color} />
        </>
      )}
      {kind === 'conic' && (
        <>
          <ellipse cx="12" cy="12" rx="8" ry="4.5" transform="rotate(-25 12 12)" stroke={color} strokeWidth="1.85" />
          <circle cx="9" cy="13.4" r="1.3" fill={color} />
          <circle cx="15" cy="10.6" r="1.3" fill={color} />
        </>
      )}
      {kind === 'triangle' && (
        <>
          <path d="M5 18.5L17.5 5.5V18.5H5Z" stroke={color} strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M14 18.5V15.2H17.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {kind === 'sequence' && (
        <>
          <path d="M17.5 5.5H7.5L13.5 12L7.5 18.5H17.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'stats' && (
        <>
          <path d="M5 19H19" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7.5 19V13M12 19V7M16.5 19V10.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}
      {kind === 'complex' && (
        <>
          <path d="M12 4V20M4 12H20" stroke={color} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
          <path d="M12 12L17.5 6.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="17.5" cy="6.5" r="1.6" fill={color} />
        </>
      )}
      {kind === 'function' && (
        <>
          <path d="M5 16C7.5 16 9 6 12 6C15 6 16.5 16 19 16" stroke={color} strokeWidth="1.95" strokeLinecap="round" />
          <path d="M4 12H20" stroke={color} strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
        </>
      )}
      {kind === 'atom' && (
        <>
          <ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(35 12 12)" stroke={color} strokeWidth="1.75" />
          <ellipse cx="12" cy="12" rx="8.5" ry="3.4" transform="rotate(-35 12 12)" stroke={color} strokeWidth="1.75" />
          <circle cx="12" cy="12" r="1.8" fill={color} />
        </>
      )}
      {kind === 'magnet' && (
        <>
          <path d="M7 5V12.5A5 5 0 0 0 17 12.5V5" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M5.5 8.5H8.5M15.5 8.5H18.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {kind === 'bolt' && (
        <path
          d="M13 3.5L6.5 13H12L11 20.5L17.5 11H12L13 3.5Z"
          stroke={color}
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {kind === 'optics' && (
        <>
          <path d="M12 4.5L19 17.5H5L12 4.5Z" stroke={color} strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M3 10.5L9.5 12.5M14.5 12.5L21 15" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
        </>
      )}
      {kind === 'wave' && (
        <path
          d="M3.5 12C5.2 6.5 7.8 6.5 9.5 12C11.2 17.5 13.8 17.5 15.5 12C17.2 6.5 18.8 7 20.5 12"
          stroke={color}
          strokeWidth="1.95"
          strokeLinecap="round"
        />
      )}
      {kind === 'orbit' && (
        <>
          <circle cx="12" cy="12" r="3.6" stroke={color} strokeWidth="1.85" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-24 12 12)" stroke={color} strokeWidth="1.65" />
        </>
      )}
      {kind === 'motion' && (
        <>
          <path d="M4.5 18C7 8.5 14 7.5 19.5 14" stroke={color} strokeWidth="1.95" strokeLinecap="round" />
          <path d="M16 14.5H19.8V10.7" stroke={color} strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {kind === 'thermo' && (
        <>
          <path
            d="M14 14.2V6A2 2 0 1 0 10 6V14.2A3.6 3.6 0 1 0 14 14.2Z"
            stroke={color}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="16.5" r="1.4" fill={color} />
        </>
      )}
      {kind === 'fluid' && (
        <path
          d="M12 4.2C12 4.2 6.5 10.4 6.5 14.4A5.5 5.5 0 0 0 17.5 14.4C17.5 10.4 12 4.2 12 4.2Z"
          stroke={color}
          strokeWidth="1.85"
          strokeLinejoin="round"
        />
      )}
      {kind === 'chip' && (
        <>
          <rect x="7" y="7" width="10" height="10" rx="2" stroke={color} strokeWidth="1.8" />
          <path
            d="M10 4V7M14 4V7M10 17V20M14 17V20M4 10H7M4 14H7M17 10H20M17 14H20"
            stroke={color}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'ruler' && (
        <>
          <rect x="4" y="8" width="16" height="8" rx="1.8" stroke={color} strokeWidth="1.8" />
          <path d="M8 8V11.5M12 8V12.5M16 8V11.5" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
      {kind === 'ring' && (
        <>
          <path d="M12 4L18.5 7.8V16.2L12 20L5.5 16.2V7.8L12 4Z" stroke={color} strokeWidth="1.85" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.2" stroke={color} strokeWidth="1.5" strokeDasharray="2 2" />
        </>
      )}
      {kind === 'battery' && (
        <>
          <rect x="5" y="7" width="14" height="11" rx="2" stroke={color} strokeWidth="1.8" />
          <path d="M8.5 5V7M15.5 5V7M8 12.5H11M13 12.5H16M14.5 11V14" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
      {kind === 'lattice' && (
        <>
          <circle cx="12" cy="6.5" r="2.1" stroke={color} strokeWidth="1.75" />
          <circle cx="7" cy="16.5" r="2.1" stroke={color} strokeWidth="1.75" />
          <circle cx="17" cy="16.5" r="2.1" stroke={color} strokeWidth="1.75" />
          <path d="M10.9 8.3L8.1 14.7M13.1 8.3L15.9 14.7M9.1 16.5H14.9" stroke={color} strokeWidth="1.65" strokeLinecap="round" />
        </>
      )}
      {kind === 'flask' && (
        <>
          <path
            d="M9.5 4H14.5M10.5 4V9L6 16.8C5.4 17.9 6.2 19.2 7.4 19.2H16.6C17.8 19.2 18.6 17.9 18 16.8L13.5 9V4"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7.6 14.2H16.4" stroke={color} strokeWidth="1.55" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};
