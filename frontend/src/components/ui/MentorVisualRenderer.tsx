import { useEffect, useMemo, useRef, useState } from 'react';
import { MathText } from './MathText';

export interface MentorVisualBlockData {
  type: 'visual';
  visual_id?: string | null;
  mode: 'asset' | 'renderer' | 'gemini_dynamic';
  visual_kind: 'diagram' | 'animation' | 'comparison';
  asset_id?: string | null;
  renderer?: string | null;
  params?: Record<string, unknown>;
  caption: string;
  alt_text: string;
  asset_url?: string | null;
  static_asset_url?: string | null;
  prompt_hint?: string | null;
  svg_markup?: string | null;
  status?: 'pending' | 'ready' | 'fallback';
  visual_source?: 'asset' | 'renderer' | 'gemini';
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function useAnimationClock(isPlaying: boolean, isStatic: boolean, durationSec: number, replayKey: number) {
  const [phase, setPhase] = useState(0.32);
  const lastTimeRef = useRef<number | null>(null);

  useEffect(() => {
    setPhase(isStatic ? 0.38 : 0);
    lastTimeRef.current = null;
  }, [replayKey, isStatic]);

  useEffect(() => {
    if (!isPlaying || isStatic) {
      lastTimeRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now;
      }
      const dt = (now - lastTimeRef.current) / 1000;
      lastTimeRef.current = now;
      setPhase((prev) => (prev + dt / durationSec) % 1);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isStatic, durationSec]);

  return phase;
}

function clampNum(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function ProjectileTrajectorySvg({
  params,
  phase,
  animated,
  isStatic,
}: {
  params: Record<string, unknown>;
  phase: number;
  animated: boolean;
  isStatic: boolean;
}) {
  const angleDeg = clampNum(params.angle_deg, 45, 5, 85);
  const speed = clampNum(params.speed_mps, 28, 5, 80);
  const g = clampNum(params.gravity, 9.8, 1, 25);

  const theta = (angleDeg * Math.PI) / 180;
  const vx = speed * Math.cos(theta);
  const uy = speed * Math.sin(theta);
  const totalTime = (2 * uy) / g;
  const range = vx * totalTime;
  const hMax = (uy * uy) / (2 * g);

  const left = 58;
  const right = 395;
  const groundY = 196;
  const topPad = 34;
  const plotW = right - left;
  const plotH = groundY - topPad;

  const toX = (tNorm: number) => left + tNorm * plotW;
  const toY = (tNorm: number) => groundY - 4 * tNorm * (1 - tNorm) * (plotH - 12);

  const pathD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 50; i += 1) {
      const f = i / 50;
      pts.push(`${i === 0 ? 'M' : 'L'} ${toX(f).toFixed(1)} ${toY(f).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [plotW, plotH]);

  const activeT = animated && !isStatic ? phase : 0.34;
  const bx = toX(activeT);
  const by = toY(activeT);
  const vyInstant = uy * (1 - 2 * activeT);
  const vyScale = Math.max(-44, Math.min(44, (vyInstant / Math.max(speed, 1)) * 54));
  const vxScale = Math.max(18, Math.min(54, (vx / Math.max(speed, 1)) * 54));

  const strobeSamples = [0.0, 0.2, 0.4, 0.5, 0.6, 0.8, 1.0];

  return (
    <svg
      viewBox="0 0 430 250"
      className="mv-visual-svg"
      role="img"
      aria-label={`Projectile trajectory at ${angleDeg} degrees`}
    >
      <defs>
        <marker id="mvArrowPink" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#db2777" />
        </marker>
        <marker id="mvArrowBlue" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#0284c7" />
        </marker>
        <marker id="mvArrowGreen" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#16a34a" />
        </marker>
      </defs>

      <rect x="0" y="0" width="430" height="250" fill="#fcfcfd" />

      {/* Axes */}
      <line x1={left} y1={groundY} x2={412} y2={groundY} stroke="#1e293b" strokeWidth="2" />
      <line x1={left} y1={groundY} x2={left} y2={20} stroke="#1e293b" strokeWidth="2" />
      <text x={left - 8} y={24} textAnchor="end" fontSize="11" fontWeight="700" fill="#334155">
        y
      </text>
      <text x={412} y={groundY + 16} textAnchor="end" fontSize="11" fontWeight="700" fill="#334155">
        x
      </text>

      {/* Peak guide */}
      <line
        x1={(left + right) / 2}
        y1={toY(0.5)}
        x2={(left + right) / 2}
        y2={groundY}
        stroke="#cbd5e1"
        strokeDasharray="4 4"
        strokeWidth="1.3"
      />
      <text x={(left + right) / 2} y={toY(0.5) - 10} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">
        Peak: v_y = 0, H = {hMax.toFixed(1)} m
      </text>

      {/* Parabola */}
      <path d={pathD} fill="none" stroke="#4f46e5" strokeWidth="2.8" strokeLinecap="round" />

      {/* Strobe dots when static or animated comparison */}
      {isStatic &&
        strobeSamples.map((s) => (
          <g key={s}>
            <circle cx={toX(s)} cy={toY(s)} r="4" fill="#6366f1" opacity="0.72" />
            <circle cx={toX(s)} cy={groundY} r="3.5" fill="#0284c7" opacity="0.7" />
            <circle cx={left} cy={toY(s)} r="3.5" fill="#db2777" opacity="0.7" />
          </g>
        ))}

      {/* Launch vector at origin */}
      {!animated && (
        <g>
          <line
            x1={left}
            y1={groundY}
            x2={left + 58 * Math.cos(theta)}
            y2={groundY - 58 * Math.sin(theta)}
            stroke="#db2777"
            strokeWidth="2.5"
            markerEnd="url(#mvArrowPink)"
          />
          <text
            x={left + 64 * Math.cos(theta)}
            y={groundY - 64 * Math.sin(theta)}
            fontSize="11"
            fontWeight="700"
            fill="#db2777"
          >
            u = {speed} m/s
          </text>
          <text x={left + 32} y={groundY - 8} fontSize="10.5" fontWeight="700" fill="#334155">
            θ = {angleDeg}°
          </text>
        </g>
      )}

      {/* Projection guides + simultaneous x & y shadow dots */}
      <line x1={bx} y1={by} x2={bx} y2={groundY} stroke="#93c5fd" strokeDasharray="3 3" strokeWidth="1.2" />
      <line x1={bx} y1={by} x2={left} y2={by} stroke="#f9a8d4" strokeDasharray="3 3" strokeWidth="1.2" />

      {/* Horizontal v_x vector + shadow */}
      <line x1={bx} y1={by} x2={bx + vxScale} y2={by} stroke="#0284c7" strokeWidth="2.2" markerEnd="url(#mvArrowBlue)" />
      <circle cx={bx} cy={groundY} r="5.5" fill="#0284c7" />
      <text x={bx} y={groundY + 16} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0284c7">
        x(t) constant v_x
      </text>

      {/* Vertical v_y vector + shadow */}
      {Math.abs(vyScale) > 3 && (
        <line
          x1={bx}
          y1={by}
          x2={bx}
          y2={by - vyScale}
          stroke="#db2777"
          strokeWidth="2.2"
          markerEnd="url(#mvArrowPink)"
        />
      )}
      <circle cx={left} cy={by} r="5.5" fill="#db2777" />
      <text x={left - 8} y={by + 3} textAnchor="end" fontSize="10" fontWeight="700" fill="#db2777">
        y(t)
      </text>

      {/* Moving projectile ball */}
      <circle cx={bx} cy={by} r="7.5" fill="#f97316" stroke="#ffffff" strokeWidth="2" />

      {/* Readout strip */}
      <rect x="64" y="218" width="352" height="24" rx="7" fill="#ffffff" stroke="#e4e4e7" />
      <text x="74" y="234" fontSize="10.5" fontWeight="600" fill="#334155">
        v_x = {vx.toFixed(1)} m/s | v_y = {vyInstant.toFixed(1)} m/s | R = {range.toFixed(1)} m | T = {totalTime.toFixed(2)} s
      </text>
    </svg>
  );
}

function DimensionalComparisonView({ params }: { params: Record<string, unknown> }) {
  const leftTitle = typeof params.left_title === 'string' ? params.left_title : 'Quantity / Expression';
  const rightTitle = typeof params.right_title === 'string' ? params.right_title : 'Dimensional Formula';
  const equationCheck =
    typeof params.equation_check === 'string' && params.equation_check.trim()
      ? params.equation_check
      : '[v^2] = [u^2 + 2as] -> [L^2 T^-2]';

  const rawRows = Array.isArray(params.rows) ? params.rows : [];
  const rows =
    rawRows.length > 0
      ? rawRows.map((row) => {
          const item = (row ?? {}) as Record<string, unknown>;
          return {
            quantity: String(item.quantity ?? 'Quantity'),
            formula: String(item.formula ?? ''),
            dimension: String(item.dimension ?? '[M^0 L^0 T^0]'),
          };
        })
      : [
          { quantity: 'Force (F)', formula: 'm × a', dimension: '[M L T^-2]' },
          { quantity: 'Work / Energy', formula: 'F × d', dimension: '[M L^2 T^-2]' },
          { quantity: 'Pressure (P)', formula: 'F / A', dimension: '[M L^-1 T^-2]' },
        ];

  return (
    <div className="mv-dim-wrap">
      <table className="mv-dim-table">
        <thead>
          <tr>
            <th>{leftTitle}</th>
            <th>Relation</th>
            <th>{rightTitle}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={`${row.quantity}-${idx}`}>
              <td>
                <strong>
                  <MathText text={row.quantity} />
                </strong>
              </td>
              <td>{row.formula ? <MathText text={row.formula} /> : 'Base'}</td>
              <td>
                <MathText text={row.dimension} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mv-dim-check">
        Homogeneity Check: <MathText text={equationCheck} />
      </div>
    </div>
  );
}

function FbdRendererSvg({ params }: { params: Record<string, unknown> }) {
  const angle = clampNum(params.angle_deg, 30, 5, 75);
  const mu = clampNum(params.mu, 0.25, 0, 1.5);
  const showComp = params.show_components !== false;

  const rad = (angle * Math.PI) / 180;
  const xBase = 65;
  const yBase = 195;
  const run = 270;
  const rise = run * Math.tan(rad);
  const topY = Math.max(40, yBase - rise);
  const cx = 205;
  const cy = yBase - (cx - xBase) * ((yBase - topY) / run) - 18;
  const slopeAngle = -Math.atan2(yBase - topY, run) * (180 / Math.PI);

  return (
    <svg viewBox="0 0 410 230" className="mv-visual-svg" role="img" aria-label={`Inclined plane free body diagram at ${angle} degrees`}>
      <defs>
        <marker id="mvFbdBlue" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#0284c7" />
        </marker>
        <marker id="mvFbdRed" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#dc2626" />
        </marker>
        <marker id="mvFbdGreen" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="#16a34a" />
        </marker>
      </defs>
      <rect width="410" height="230" fill="#fcfcfd" />
      <polygon points={`${xBase},${yBase} ${xBase + run},${yBase} ${xBase + run},${topY}`} fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
      <text x={xBase + 38} y={yBase - 8} fontSize="11" fontWeight="700" fill="#1e293b">
        θ = {angle}°
      </text>

      <g transform={`translate(${cx},${cy}) rotate(${slopeAngle})`}>
        <rect x="-22" y="-16" width="44" height="32" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
        <text x="0" y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
          m
        </text>
        <line x1="0" y1="-16" x2="0" y2="-72" stroke="#0284c7" strokeWidth="2.4" markerEnd="url(#mvFbdBlue)" />
        <text x="8" y="-66" fontSize="11" fontWeight="700" fill="#0284c7">
          N = mg cos θ
        </text>
        <line x1="0" y1="0" x2="58" y2="0" stroke="#16a34a" strokeWidth="2.2" markerEnd="url(#mvFbdGreen)" />
        <text x="58" y="-8" fontSize="10.5" fontWeight="700" fill="#16a34a">
          f = μN (μ={mu})
        </text>
        {showComp && (
          <>
            <line x1="0" y1="0" x2="-60" y2="0" stroke="#db2777" strokeDasharray="4 3" strokeWidth="2" markerEnd="url(#mvFbdRed)" />
            <text x="-64" y="-8" textAnchor="end" fontSize="10.5" fontWeight="700" fill="#db2777">
              mg sin θ
            </text>
          </>
        )}
      </g>

      <line x1={cx} y1={cy} x2={cx} y2={Math.min(220, cy + 72)} stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#mvFbdRed)" />
      <text x={cx + 8} y={Math.min(218, cy + 68)} fontSize="11" fontWeight="700" fill="#dc2626">
        mg
      </text>
    </svg>
  );
}

function OrbitalRendererSvg({ params }: { params: Record<string, unknown> }) {
  const orbitals = Array.isArray(params.orbitals) && params.orbitals.length > 0 ? params.orbitals.map(String) : ['s', 'px', 'dxy'];
  const highlight = String(params.highlight ?? orbitals[0]);
  const cols = orbitals.slice(0, 4);
  const width = 420;
  const colW = width / cols.length;

  return (
    <svg viewBox="0 0 420 180" className="mv-visual-svg" role="img" aria-label={`Atomic orbital shapes: ${cols.join(', ')}`}>
      <rect width="420" height="180" fill="#fcfcfd" />
      {cols.map((orb, idx) => {
        const cx = colW * idx + colW / 2;
        const cy = 84;
        const isHl = orb === highlight;
        return (
          <g key={`${orb}-${idx}`}>
            <rect
              x={colW * idx + 8}
              y={14}
              width={colW - 16}
              height={152}
              rx={12}
              fill="#ffffff"
              stroke={isHl ? '#db2777' : '#e4e4e7'}
              strokeWidth={isHl ? 2 : 1.2}
            />
            <line x1={cx - 38} y1={cy} x2={cx + 38} y2={cy} stroke="#cbd5e1" strokeWidth="1" />
            <line x1={cx} y1={cy - 38} x2={cx} y2={cy + 38} stroke="#cbd5e1" strokeWidth="1" />
            {orb === 's' && <circle cx={cx} cy={cy} r="28" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />}
            {(orb === 'px' || orb === 'py' || orb === 'pz') && (
              <g transform={orb === 'py' ? `rotate(90 ${cx} ${cy})` : orb === 'pz' ? `rotate(45 ${cx} ${cy})` : undefined}>
                <ellipse cx={cx - 19} cy={cy} rx="19" ry="12" fill="#fce7f3" stroke="#db2777" strokeWidth="2" />
                <ellipse cx={cx + 19} cy={cy} rx="19" ry="12" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
                <text x={cx - 19} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#9d174d">
                  −
                </text>
                <text x={cx + 19} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">
                  +
                </text>
              </g>
            )}
            {orb.startsWith('d') && (
              <g transform={orb === 'dx2-y2' ? `rotate(45 ${cx} ${cy})` : undefined}>
                <ellipse cx={cx - 15} cy={cy - 15} rx="14" ry="8" transform={`rotate(45 ${cx - 15} ${cy - 15})`} fill="#dbeafe" stroke="#2563eb" strokeWidth="1.8" />
                <ellipse cx={cx + 15} cy={cy + 15} rx="14" ry="8" transform={`rotate(45 ${cx + 15} ${cy + 15})`} fill="#dbeafe" stroke="#2563eb" strokeWidth="1.8" />
                <ellipse cx={cx + 15} cy={cy - 15} rx="14" ry="8" transform={`rotate(-45 ${cx + 15} ${cy - 15})`} fill="#fce7f3" stroke="#db2777" strokeWidth="1.8" />
                <ellipse cx={cx - 15} cy={cy + 15} rx="14" ry="8" transform={`rotate(-45 ${cx - 15} ${cy + 15})`} fill="#fce7f3" stroke="#db2777" strokeWidth="1.8" />
              </g>
            )}
            <text x={cx} y={148} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
              {orb} orbital
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ShmPhasorSvg({
  params,
  phase,
  isStatic,
}: {
  params: Record<string, unknown>;
  phase: number;
  isStatic: boolean;
}) {
  const amplitude = clampNum(params.amplitude, 2, 0.5, 5);
  const phaseRad = (clampNum(params.phase_deg, 0, 0, 360) * Math.PI) / 180;
  const theta = (isStatic ? 0.25 : phase) * 2 * Math.PI + phaseRad;

  const cx = 92;
  const cy = 110;
  const radius = 56;
  const px = cx + radius * Math.cos(theta);
  const py = cy - radius * Math.sin(theta);

  const waveStart = 186;
  const waveW = 216;
  const wavePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 60; i += 1) {
      const f = i / 60;
      const ang = f * 2 * Math.PI + phaseRad;
      const x = waveStart + f * waveW;
      const y = cy - radius * Math.sin(ang);
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [phaseRad]);

  const normFrac = (((theta - phaseRad) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI);
  const wx = waveStart + normFrac * waveW;

  return (
    <svg viewBox="0 0 430 220" className="mv-visual-svg" role="img" aria-label="SHM rotating phasor and displacement sine wave">
      <rect width="430" height="220" fill="#fcfcfd" />
      <circle cx={cx} cy={cy} r={radius} fill="#ffffff" stroke="#4f46e5" strokeWidth="2.2" />
      <line x1={cx - radius - 14} y1={cy} x2={414} y2={cy} stroke="#cbd5e1" strokeWidth="1.4" />
      <line x1={cx} y1={cy - radius - 14} x2={cx} y2={cy + radius + 14} stroke="#cbd5e1" strokeWidth="1.4" />

      <line x1={cx} y1={cy} x2={px} y2={py} stroke="#db2777" strokeWidth="2.8" />
      <circle cx={px} cy={py} r="5.5" fill="#db2777" />
      <line x1={px} y1={py} x2={wx} y2={py} stroke="#0284c7" strokeDasharray="4 3" strokeWidth="1.6" />

      <path d={wavePath} fill="none" stroke="#0284c7" strokeWidth="2.6" />
      <circle cx={wx} cy={py} r="6" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />

      <text x={cx} y={196} textAnchor="middle" fontSize="11" fontWeight="700" fill="#334155">
        Phasor Circle (A = {amplitude})
      </text>
      <text x={waveStart + waveW / 2} y={196} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0284c7">
        x(t) = {amplitude} sin(ωt + φ)
      </text>
    </svg>
  );
}

function FunctionGraphSvg({
  params,
  phase,
  isStatic,
}: {
  params: Record<string, unknown>;
  phase: number;
  isStatic: boolean;
}) {
  const preset = String(params.preset ?? 'parabola_shift');
  const xLabel = String(params.x_label ?? 'x');
  const yLabel = String(params.y_label ?? 'f(x)');
  const t = isStatic ? 0.6 : phase;

  const ox = 210;
  const oy = 148;

  const curvePts = (shift: number) => {
    const pts: string[] = [];
    for (let i = -30; i <= 30; i += 1) {
      const xv = i / 10;
      let yv = 0;
      if (preset === 'sine_phase') {
        yv = 1.4 * Math.sin(xv * 1.4 + shift * 1.8);
      } else if (preset === 'exp_decay') {
        yv = 2.0 * Math.exp(-0.55 * (xv + 1.5)) * (0.6 + 0.5 * shift) - 0.5;
      } else {
        yv = 0.45 * Math.pow(xv - shift, 2) - 0.8;
      }
      const sx = ox + xv * 46;
      const sy = oy - yv * 34;
      pts.push(`${i === -30 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  const shiftVal = preset === 'tangent_slope' ? 0 : Math.sin(t * Math.PI * 2) * 1.1;
  const xPos = -1.6 + t * 3.2;
  const yPos = 0.45 * Math.pow(xPos - shiftVal, 2) - 0.8;
  const sx = ox + xPos * 46;
  const sy = oy - yPos * 34;

  return (
    <svg viewBox="0 0 420 220" className="mv-visual-svg" role="img" aria-label={`Function graph animation (${preset})`}>
      <rect width="420" height="220" fill="#fcfcfd" />
      <line x1="24" y1={oy} x2="396" y2={oy} stroke="#94a3b8" strokeWidth="1.5" />
      <line x1={ox} y1="20" x2={ox} y2="202" stroke="#94a3b8" strokeWidth="1.5" />
      <path d={curvePts(0)} fill="none" stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="2" />
      <path d={curvePts(shiftVal)} fill="none" stroke="#4f46e5" strokeWidth="2.8" />
      <circle cx={sx} cy={sy} r="5.5" fill="#db2777" stroke="#ffffff" strokeWidth="1.8" />
      <text x="392" y={oy - 6} textAnchor="end" fontSize="11" fontWeight="700" fill="#475569">
        {xLabel}
      </text>
      <text x={ox + 8} y="28" fontSize="11" fontWeight="700" fill="#475569">
        {yLabel}
      </text>
    </svg>
  );
}

export function MentorVisualRenderer({ block }: { block: MentorVisualBlockData }) {
  const reducedMotion = usePrefersReducedMotion();
  const isAnimation = block.visual_kind === 'animation';

  const [isPlaying, setIsPlaying] = useState<boolean>(() => !reducedMotion);
  const [isStaticFrame, setIsStaticFrame] = useState<boolean>(() => reducedMotion);
  const [replayKey, setReplayKey] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const svgContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [block.asset_url, block.svg_markup, block.visual_id]);

  useEffect(() => {
    if (reducedMotion) {
      setIsStaticFrame(true);
      setIsPlaying(false);
    }
  }, [reducedMotion]);

  const phase = useAnimationClock(isAnimation && isPlaying, isStaticFrame, 4.2, replayKey);

  useEffect(() => {
    const host = svgContainerRef.current;
    if (!host || !block.svg_markup) return;
    const svgEl = host.querySelector('svg') as (SVGSVGElement & {
      pauseAnimations?: () => void;
      unpauseAnimations?: () => void;
      setCurrentTime?: (sec: number) => void;
    }) | null;
    if (!svgEl) return;
    try {
      if (isStaticFrame) {
        svgEl.pauseAnimations?.();
        svgEl.setCurrentTime?.(1.4);
      } else if (!isPlaying) {
        svgEl.pauseAnimations?.();
      } else {
        if (replayKey > 0) svgEl.setCurrentTime?.(0);
        svgEl.unpauseAnimations?.();
      }
    } catch {
      // ignore if SMIL control is unsupported in non-browser environment
    }
  }, [block.svg_markup, isAnimation, isPlaying, isStaticFrame, replayKey]);

  const handleTogglePlay = () => {
    if (isStaticFrame) {
      setIsStaticFrame(false);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReplay = () => {
    setIsStaticFrame(false);
    setIsPlaying(true);
    setReplayKey((prev) => prev + 1);
  };

  const handleToggleStatic = () => {
    setIsStaticFrame((prev) => {
      const next = !prev;
      if (next) {
        setIsPlaying(false);
      } else {
        setIsPlaying(true);
      }
      return next;
    });
  };

  const renderVisualContent = () => {
    if (block.mode === 'gemini_dynamic' && block.status === 'pending' && !block.svg_markup) {
      return (
        <div className="mv-visual-pending">
          <span>Generating dynamic visual…</span>
        </div>
      );
    }

    if (imgFailed || block.status === 'fallback') {
      return (
        <div className="mv-visual-fallback" role="note">
          <div className="mv-fallback-badge">Static Schematic</div>
          <div className="mv-fallback-body">{block.alt_text}</div>
        </div>
      );
    }

    if (block.svg_markup && !(isAnimation && isStaticFrame && block.mode === 'asset' && block.static_asset_url)) {
      return (
        <div
          ref={svgContainerRef}
          className={`mv-gemini-svg-host ${!isPlaying || isStaticFrame ? 'is-paused' : ''}`}
          role="img"
          aria-label={block.alt_text}
          dangerouslySetInnerHTML={{ __html: block.svg_markup }}
        />
      );
    }

    if (block.mode === 'asset') {
      const baseSrc =
        isAnimation && (isStaticFrame || !isPlaying)
          ? block.static_asset_url || block.asset_url
          : block.asset_url;
      const src =
        baseSrc && isAnimation && !isStaticFrame && isPlaying && replayKey > 0
          ? `${baseSrc}${baseSrc.includes('?') ? '&' : '?'}r=${replayKey}`
          : baseSrc;

      return src ? (
        <img
          src={src}
          alt={block.alt_text}
          className="mv-visual-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : null;
    }

    const params = block.params || {};
    switch (block.renderer) {
      case 'projectile_trajectory':
        return <ProjectileTrajectorySvg params={params} phase={0.34} animated={false} isStatic={true} />;
      case 'projectile_motion_anim':
        return <ProjectileTrajectorySvg params={params} phase={phase} animated={true} isStatic={isStaticFrame} />;
      case 'dimensional_comparison':
        return <DimensionalComparisonView params={params} />;
      case 'fbd_diagram':
        return <FbdRendererSvg params={params} />;
      case 'orbital_diagram':
        return <OrbitalRendererSvg params={params} />;
      case 'shm_phasor_anim':
        return <ShmPhasorSvg params={params} phase={phase} isStatic={isStaticFrame} />;
      case 'function_graph_anim':
        return <FunctionGraphSvg params={params} phase={phase} isStatic={isStaticFrame} />;
      default:
        return (
          <div className="mv-prose" style={{ padding: 12 }}>
            {block.alt_text}
          </div>
        );
    }
  };

  const badgeLabel =
    block.visual_kind === 'animation'
      ? 'Motion Visual'
      : block.visual_kind === 'comparison'
        ? 'Visual Comparison'
        : 'Labeled Diagram';

  return (
    <div className="mv-block mv-visual-card">
      <div className="mv-block-header">
        <span className="mv-badge mv-badge-accent">{badgeLabel}</span>
        {isAnimation && reducedMotion && <span className="mv-motion-note">Reduced motion: static default</span>}
      </div>

      <div className="mv-visual-stage">{renderVisualContent()}</div>

      {isAnimation && (
        <div className="mv-visual-controls">
          <div className="mv-btn-group">
            <button
              type="button"
              className={`mv-ctrl-btn ${!isStaticFrame && isPlaying ? 'is-active' : ''}`}
              onClick={handleTogglePlay}
              aria-pressed={!isStaticFrame && isPlaying}
            >
              {isStaticFrame || !isPlaying ? '▶ Play' : '⏸ Pause'}
            </button>
            <button type="button" className="mv-ctrl-btn" onClick={handleReplay}>
              ↺ Replay
            </button>
            <button
              type="button"
              className={`mv-ctrl-btn ${isStaticFrame ? 'is-active' : ''}`}
              onClick={handleToggleStatic}
              aria-pressed={isStaticFrame}
            >
              Static Frame
            </button>
          </div>
        </div>
      )}

      <div className="mv-visual-caption">
        <strong>What to look for:</strong> <MathText text={block.caption} />
      </div>
    </div>
  );
}
