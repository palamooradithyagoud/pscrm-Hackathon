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
