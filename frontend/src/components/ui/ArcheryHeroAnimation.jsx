import { useEffect, useRef, useState } from 'react';
import './ArcheryHeroAnimation.css';

function ArrowShape() {
  return (
    <>
      <line
        x1="118"
        y1="157"
        x2="152"
        y2="157"
        stroke="#EC4B8D"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M115 153.5 L122 157 L115 160.5"
        fill="none"
        stroke="#EC4B8D"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon points="149,152.5 158,157 149,161.5" fill="#171717" />
    </>
  );
}

export function ArcheryHeroAnimation() {
  const containerRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(
    () => typeof document === 'undefined' || !document.hidden,
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabActive(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const isPaused = !isVisible || !isTabActive;

  return (
    <div
      ref={containerRef}
      className={`archery-hero ${isPaused ? 'archery-hero--paused' : ''}`}
      role="img"
      aria-label="An archer learns from missed attempts and finally hits the target"
    >
      <svg
        className="archery-hero-svg"
        viewBox="0 0 460 340"
        preserveAspectRatio="xMidYMid meet"
      >
        <g className="target">
          <line
            x1="368"
            y1="221"
            x2="354"
            y2="250"
            stroke="#171717"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <line
            x1="396"
            y1="221"
            x2="410"
            y2="250"
            stroke="#171717"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <line
            x1="382"
            y1="224"
            x2="382"
            y2="252"
            stroke="#171717"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="382" cy="180" r="44" fill="#EC4B8D" />
          <circle cx="382" cy="180" r="35" fill="#FFF4E3" />
          <circle cx="382" cy="180" r="26" fill="#EC4B8D" />
          <circle cx="382" cy="180" r="16" fill="#FFF4E3" />
          <circle cx="382" cy="180" r="7.5" fill="#EC4B8D" />
        </g>

        <g className="impactPulse">
          <circle
            cx="382"
            cy="180"
            r="14"
            fill="none"
            stroke="#FFF4E3"
            strokeWidth="3.5"
          />
        </g>

        <g className="archer">
          <line
            x1="85"
            y1="198"
            x2="69"
            y2="248"
            stroke="#171717"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <line
            x1="63"
            y1="248"
            x2="70"
            y2="248"
            stroke="#171717"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <line
            x1="85"
            y1="198"
            x2="103"
            y2="248"
            stroke="#171717"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <line
            x1="102"
            y1="248"
            x2="110"
            y2="248"
            stroke="#171717"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <line
            x1="85"
            y1="198"
            x2="87"
            y2="154"
            stroke="#171717"
            strokeWidth="4.6"
            strokeLinecap="round"
          />

          <g className="archer-head">
            <circle
              cx="87"
              cy="136"
              r="14.5"
              fill="#F4B6D7"
              stroke="#171717"
              strokeWidth="4.2"
            />
            <circle cx="91" cy="134.5" r="1.7" fill="#171717" />
            <circle cx="96.5" cy="134.8" r="1.7" fill="#171717" />
          </g>

          <g className="bow-rig">
            <line
              x1="87"
              y1="157"
              x2="127"
              y2="157"
              stroke="#171717"
              strokeWidth="4.2"
              strokeLinecap="round"
            />

            <g className="bow">
              <path
                d="M118 120 Q138 157 118 194"
                fill="none"
                stroke="#171717"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
            </g>

            <g className="bowString">
              <path
                d="M118 120 L100 157 L118 194"
                fill="none"
                stroke="#171717"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>

            <g className="pull-arm">
              <path
                d="M87 157 L102 164 L117 157"
                fill="none"
                stroke="#171717"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </g>
        </g>

        <g className="missArrow">
          <ArrowShape />
        </g>

        <g className="outerRingArrow">
          <ArrowShape />
        </g>

        <g className="bullseyeArrow">
          <ArrowShape />
        </g>

        <g className="message">
          <text
            x="230"
            y="286"
            textAnchor="middle"
            className="archery-msg-sub"
          >
            Miss. Learn. Aim again.
          </text>
          <text
            x="230"
            y="316"
            textAnchor="middle"
            className="archery-msg-rankup"
          >
            RANK UP.
          </text>
        </g>
      </svg>
    </div>
  );
}

export default ArcheryHeroAnimation;
