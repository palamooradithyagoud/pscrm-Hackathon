import React from 'react';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const PlusIcon: React.FC<IconProps> = ({
  size = 14,
  color = 'currentColor',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M3.75 12H20.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 3.75V20.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MinusIcon: React.FC<IconProps> = ({
  size = 14,
  color = 'currentColor',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M3.75 12H20.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ArrowUpRightIcon: React.FC<IconProps> = ({
  size = 14,
  color = 'currentColor',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M6 18L13.125 10.875"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.25 6H18V15.75Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StarIcon: React.FC<IconProps> = ({
  size = 15,
  color = '#f5b93a',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M12 17.727L17.13 20.882C17.402 21.047 17.747 21.032 18.004 20.844C18.261 20.656 18.379 20.332 18.304 20.022L16.909 14.136L21.474 10.198C21.712 9.989 21.803 9.659 21.706 9.358C21.608 9.056 21.341 8.842 21.025 8.813L15.034 8.325L12.726 2.738C12.605 2.443 12.319 2.25 12 2.25C11.682 2.25 11.395 2.443 11.274 2.738L8.966 8.325L2.975 8.813C2.657 8.84 2.387 9.056 2.289 9.359C2.191 9.662 2.285 9.995 2.526 10.203L7.091 14.14L5.696 20.022C5.621 20.332 5.739 20.656 5.996 20.844C6.253 21.032 6.598 21.047 6.87 20.882Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const StackIcon: React.FC<IconProps> = ({
  size = 16,
  color = 'currentColor',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M3 16.5L12 21.75L21 16.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3 12L12 17.25L21 12"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M3 7.5L12 12.75L21 7.5L12 2.25Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({
  size = 16,
  color = 'currentColor',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <circle
      cx="12"
      cy="12"
      r="9"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 6.75V12H17.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const LightningIcon: React.FC<IconProps> = ({
  size = 13,
  color = '#ffffff',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M15 1.5L13.5 9L19.5 11.25L9 22.5L10.5 15L4.5 12.75Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlayIcon: React.FC<IconProps> = ({
  size = 11,
  color = '#ffffff',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M6.75 3.739V20.262C6.755 20.53 6.903 20.775 7.138 20.905C7.373 21.034 7.66 21.028 7.889 20.889L21.397 12.628C21.616 12.495 21.75 12.257 21.75 12C21.75 11.744 21.616 11.506 21.397 11.373L7.889 3.112C7.66 2.973 7.373 2.967 7.138 3.096C6.903 3.225 6.755 3.471 6.75 3.739Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({
  size = 8,
  color = '#ffffff',
  strokeWidth = 3,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M6 12.75L9.75 16.5L18.75 7.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const TrophyIcon: React.FC<IconProps> = ({
  size = 11,
  color = '#ffffff',
  strokeWidth = 1.5,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M9 21H15M12 17.25V21"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.438 12H4.5C2.843 12 1.5 10.657 1.5 9V7.5C1.5 7.086 1.836 6.75 2.25 6.75H5.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M18.563 12H19.5C21.157 12 22.5 10.657 22.5 9V7.5C22.5 7.086 22.164 6.75 21.75 6.75H18.75"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.25 4.5H18.75V10.416C18.75 14.138 15.773 17.222 12.052 17.25C10.252 17.264 8.522 16.559 7.245 15.291C5.968 14.024 5.25 12.299 5.25 10.5Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const InstagramIcon: React.FC<IconProps> = ({
  size = 19,
  color = 'currentColor',
  strokeWidth = 1.5,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M7.5 21C5.015 21 3 18.985 3 16.5V7.5C3 5.015 5.015 3 7.5 3H16.5C18.985 3 21 5.015 21 7.5V16.5C21 18.985 18.985 21 16.5 21H7.5Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3.75" stroke={color} strokeWidth={strokeWidth} />
    <circle cx="16.875" cy="7.125" r="1.125" fill={color} />
  </svg>
);

export const LinkedInIcon: React.FC<IconProps> = ({
  size = 19,
  color = 'currentColor',
  strokeWidth = 1.5,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3.75 21C3.336 21 3 20.664 3 20.25V3.75C3 3.336 3.336 3 3.75 3H20.25C20.664 3 21 3.336 21 3.75V20.25C21 20.664 20.664 21 20.25 21H3.75Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11.25 10.5V16.5M8.25 10.5V16.5M11.25 13.125C11.25 11.675 12.425 10.5 13.875 10.5C15.325 10.5 16.5 11.675 16.5 13.125V16.5"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8.25" cy="7.875" r="1.125" fill={color} />
  </svg>
);

export const YouTubeIcon: React.FC<IconProps> = ({
  size = 19,
  color = 'currentColor',
  strokeWidth = 1.5,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M15 12L10.5 9V15Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M2.25 12C2.25 14.804 2.538 16.449 2.757 17.294C2.875 17.761 3.209 18.143 3.656 18.321C6.799 19.533 12 19.5 12 19.5C12 19.5 17.201 19.533 20.344 18.321C20.792 18.144 21.128 17.762 21.247 17.294C21.466 16.45 21.754 14.804 21.754 12C21.754 9.196 21.466 7.552 21.247 6.706C21.129 6.237 20.793 5.853 20.344 5.675C17.201 4.467 12 4.5 12 4.5C12 4.5 6.799 4.467 3.656 5.679C3.207 5.858 2.871 6.242 2.753 6.711C2.538 7.551 2.25 9.196 2.25 12Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface TargetBoardIconProps {
  size?: number;
  ringColor?: string;
  bullseyeColor?: string;
  knockoutColor?: string;
  className?: string;
}

export const TargetBoardIcon: React.FC<TargetBoardIconProps> = ({
  size = 24,
  ringColor = '#171717',
  bullseyeColor = '#e6007e',
  knockoutColor = '#ffffff',
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="14" cy="18" r="11.2" stroke={ringColor} strokeWidth="2.2" />
    <circle cx="14" cy="18" r="7" stroke={ringColor} strokeWidth="2.1" />
    <circle cx="14" cy="18" r="3.2" fill={bullseyeColor} />
    <line
      x1="25.5"
      y1="6.5"
      x2="16.4"
      y2="15.6"
      stroke={knockoutColor}
      strokeWidth="4.4"
      strokeLinecap="round"
    />
    <line
      x1="28"
      y1="4"
      x2="14.5"
      y2="17.5"
      stroke={ringColor}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M25 2.5V7H29.5"
      stroke={ringColor}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HomeIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 1.85,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M3.75 10.5L12 3.5L20.25 10.5V19.5C20.25 20.052 19.802 20.5 19.25 20.5H14.75V14.75C14.75 14.198 14.302 13.75 13.75 13.75H10.25C9.698 13.75 9.25 14.198 9.25 14.75V20.5H4.75C4.198 20.5 3.75 20.052 3.75 19.5V10.5Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PlayButtonIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 1.85,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <rect
      x="3.5"
      y="4"
      width="17"
      height="16"
      rx="4.5"
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M10.25 8.75L15.75 12L10.25 15.25V8.75Z"
      fill={color}
      stroke={color}
      strokeWidth={strokeWidth * 0.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DoubtsIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 1.85,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M12 20.25C16.971 20.25 21 16.556 21 12C21 7.444 16.971 3.75 12 3.75C7.029 3.75 3 7.444 3 12C3 13.972 3.756 15.783 5.019 17.204L3.75 20.25L7.342 19.044C8.72 19.812 10.312 20.25 12 20.25Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.75 9.5C9.75 8.257 10.757 7.25 12 7.25C13.243 7.25 14.25 8.257 14.25 9.5C14.25 10.483 13.619 11.318 12.739 11.625C12.288 11.782 12 12.212 12 12.689V13.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="15.85" r="0.95" fill={color} />
  </svg>
);

export const MockIcon: React.FC<IconProps> = ({
  size = 22,
  color = 'currentColor',
  strokeWidth = 1.85,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M9 4.75H6.75C5.922 4.75 5.25 5.422 5.25 6.25V19.5C5.25 20.328 5.922 21 6.75 21H17.25C18.078 21 18.75 20.328 18.75 19.5V6.25C18.75 5.422 18.078 4.75 17.25 4.75H15"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect
      x="9"
      y="3"
      width="6"
      height="3.25"
      rx="1"
      stroke={color}
      strokeWidth={strokeWidth}
    />
    <path
      d="M8.75 12L10.75 14L15.25 9.75"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.75 17H15.25"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({
  size = 14,
  color = 'currentColor',
  strokeWidth = 2,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M9 6L15 12L9 18"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const MilestoneCrawlIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="17.5" cy="8.2" r="2" fill={color} />
    <path
      d="M6.2 18.8H3.8C3.2 18.8 2.8 18.4 2.8 17.8C2.8 17.3 3.1 16.9 3.6 16.8L7.2 16L6 13.8C5.6 13 6 12.1 6.8 11.7L11.6 9.8C12.5 9.4 13.5 9.7 14.1 10.4L16.3 13.2V17.8C16.3 18.4 15.9 18.8 15.3 18.8C14.7 18.8 14.3 18.4 14.3 17.8V14.2L12.6 12.5L9.4 13.9L10.6 16.4C11 17.2 10.6 18.2 9.7 18.6L6.2 18.8Z"
      fill={color}
    />
  </svg>
);

export const MilestoneWalkIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="13.2" cy="4.4" r="2" fill={color} />
    <path
      d="M11.6 7.5C12.7 7.3 13.7 8 13.9 9.1L14.4 11.3L17.1 12.7C17.6 13 17.8 13.6 17.5 14.1C17.2 14.6 16.6 14.8 16.1 14.5L13.5 13.1L12.9 15.2L15.6 20.1C15.9 20.6 15.7 21.2 15.2 21.5C14.7 21.8 14.1 21.6 13.8 21.1L11.3 16.6L9.1 21.1C8.8 21.6 8.2 21.8 7.7 21.6C7.2 21.3 7 20.7 7.2 20.2L10.1 14.2L10.7 10.5L8.9 12.2L8.1 14.8C7.9 15.3 7.3 15.6 6.8 15.4C6.3 15.2 6 14.7 6.2 14.1L7.1 11.2C7.2 10.9 7.4 10.7 7.6 10.5L10.8 7.8C11.1 7.6 11.3 7.5 11.6 7.5Z"
      fill={color}
    />
  </svg>
);

export const MilestoneJogIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="13.8" cy="4.3" r="2" fill={color} />
    <path
      d="M9.4 9.5L12.2 7.5C12.9 7 13.9 7.2 14.4 7.9L15.8 10.2L18.4 9.3C18.9 9.1 19.5 9.4 19.7 9.9C19.9 10.4 19.6 11 19.1 11.2L15.6 12.4C15.1 12.6 14.6 12.4 14.3 12L13.5 10.8L12.2 13.3L14.8 15.1C15.2 15.4 15.4 15.9 15.2 16.4L13.7 20.9C13.5 21.4 12.9 21.7 12.4 21.5C11.9 21.3 11.6 20.8 11.8 20.2L13 16.6L10.4 14.8L8.1 17.7L5.1 17.7C4.5 17.7 4.1 17.3 4.1 16.7C4.1 16.1 4.5 15.7 5.1 15.7H7.2L9.8 12.3L10.6 10.1L8.4 11.3L7.2 13.5C6.9 14 6.3 14.2 5.8 13.9C5.3 13.6 5.1 13 5.4 12.5L6.9 9.9C7.1 9.6 7.3 9.4 7.6 9.3L9.4 9.5Z"
      fill={color}
    />
  </svg>
);

export const MilestoneSprintIcon: React.FC<IconProps> = ({
  size = 26,
  color = 'currentColor',
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 28 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M2 8.5H7M1 12H5.5" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="17.8" cy="4.4" r="2" fill={color} />
    <path
      d="M11.8 9.2L15.2 7.5C16 7.1 17 7.4 17.5 8.1L19.1 10.4L22.2 10.2C22.8 10.2 23.2 10.6 23.2 11.2C23.2 11.8 22.8 12.2 22.2 12.2L18.4 12.4C17.9 12.4 17.5 12.2 17.2 11.8L16.3 10.5L14.5 13.1L18.2 14.9C18.7 15.1 19 15.7 18.8 16.2L17.4 20.8C17.2 21.4 16.6 21.7 16.1 21.5C15.5 21.3 15.2 20.7 15.4 20.2L16.5 16.5L13 14.9L10.3 18.2L6.8 18.9C6.2 19 5.7 18.6 5.6 18.1C5.5 17.5 5.9 17 6.4 16.9L9.2 16.3L12.1 12.6L13.1 10.4L10.8 11.6C10.3 11.9 9.7 11.7 9.4 11.2C9.1 10.7 9.3 10.1 9.8 9.8L11.8 9.2Z"
      fill={color}
    />
  </svg>
);

export const MilestoneFlagIcon: React.FC<IconProps> = ({
  size = 24,
  color = 'currentColor',
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <path d="M8.5 4.2L5.6 20.4" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
    <path
      d="M8.8 4.8L19.6 6.8L17.9 15.1L7.1 13.1L8.8 4.8Z"
      stroke={color}
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path d="M8.8 4.8L12.4 5.45L11.75 8.8L8.15 8.15L8.8 4.8Z" fill={color} />
    <path d="M16 6.13L19.6 6.8L18.95 10.15L15.35 9.48L16 6.13Z" fill={color} />
    <path d="M11.75 8.8L15.35 9.48L14.7 12.83L11.1 12.16L11.75 8.8Z" fill={color} />
    <path d="M7.5 11.5L11.1 12.16L10.76 13.78L7.16 13.12L7.5 11.5Z" fill={color} />
  </svg>
);

export const ArrowRightCircleIcon: React.FC<IconProps> = ({
  size = 12,
  color = 'currentColor',
  strokeWidth = 1.75,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" stroke={color} strokeWidth={strokeWidth} />
    <path
      d="M8.75 12H15.25M12.5 9.25L15.25 12L12.5 14.75"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const FlameStreakIcon: React.FC<IconProps> = ({
  size = 15,
  className,
  style,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} aria-hidden="true">
    <defs>
      <linearGradient id="rankup-flame-grad" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ff9a3c" />
        <stop offset="55%" stopColor="#ff3b7a" />
        <stop offset="100%" stopColor="#d6006e" />
      </linearGradient>
    </defs>
    <path
      d="M12.6 2.5C12.8 5.2 11 7.2 9.4 9C7.8 10.7 6.5 12.5 6.5 15C6.5 18.6 9.1 21.5 12.5 21.5C16.2 21.5 19 18.4 19 14.4C19 11.2 17.2 8.7 15.6 7C15.1 8.4 14.1 9.1 13.4 9.2C14.1 7.1 13.7 4.4 12.6 2.5Z"
      fill="url(#rankup-flame-grad)"
    />
    <path
      d="M12.2 12.6C12.5 14.2 11.4 15.4 10.8 16.5C10.3 17.5 10.9 19.2 12.6 19.2C14.2 19.2 15.3 17.9 15.3 16.2C15.3 14.5 14 13.3 12.2 12.6Z"
      fill="#ffe08a"
    />
  </svg>
);

const GOAL_RING_ARCS = [
  'M16.2 3.1A11.2 11.2 0 0 1 24.9 11.8',
  'M24.9 16.2A11.2 11.2 0 0 1 16.2 24.9',
  'M11.8 24.9A11.2 11.2 0 0 1 3.1 16.2',
  'M3.1 11.8A11.2 11.2 0 0 1 11.8 3.1',
];

export const SegmentedGoalRing: React.FC<{
  size?: number;
  segmentColor?: string;
  activeColor?: string;
  progress?: number;
  className?: string;
}> = ({
  size = 28,
  segmentColor = 'rgba(110, 42, 82, 0.25)',
  activeColor = '#d61f84',
  progress = 0,
  className,
}) => {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      {GOAL_RING_ARCS.map((d, idx) => {
        const segmentFill = Math.max(0, Math.min(1, clamped * 4 - idx));
        return (
          <React.Fragment key={idx}>
            <path d={d} stroke={segmentColor} strokeWidth="2.4" strokeLinecap="round" />
            {segmentFill > 0 && (
              <path
                d={d}
                pathLength={1}
                stroke={activeColor}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray={`${segmentFill} 1`}
              />
            )}
          </React.Fragment>
        );
      })}
    </svg>
  );
};

export const EditSquareIcon: React.FC<IconProps> = ({
  size = 13,
  color = 'currentColor',
  strokeWidth = 1.75,
  className,
  style,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={style}
    aria-hidden="true"
  >
    <path
      d="M11 4.5H6C4.895 4.5 4 5.395 4 6.5V18C4 19.105 4.895 20 6 20H17.5C18.605 20 19.5 19.105 19.5 18V13"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M17.25 3.75C18.078 2.922 19.422 2.922 20.25 3.75C21.078 4.578 21.078 5.922 20.25 6.75L11.75 15.25L8 16L8.75 12.25L17.25 3.75Z"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
