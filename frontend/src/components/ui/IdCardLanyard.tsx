import { useEffect, useRef, useState } from 'react';

export interface IdCardLanyardProps {
  /** Student name shown on card front and signature back. */
  name: string;
  /** Student email address shown on the ID card. */
  email: string;
  /** Exam label shown on the card (defaults to JEE Mains). */
  exam?: string;
  /** Horizontal anchor within the drawer container (percentage or px). */
  anchorX?: string;
  /** Vertical anchor offset in px from the top of the drawer container. */
  anchorY?: number;
  /** Show subtle drag/flip hint until first interaction. */
  showHint?: boolean;
  className?: string;
}

const ID_CARD_CSS = `
.idcl-root {
  --idcl-accent: #d61f84;
  --idcl-accent-bright: #ff4fa8;
  --idcl-accent-dim: #7d0a48;
  --idcl-card: #fffafc;
  --idcl-card-2: #fce9f3;
  --idcl-card-ink: #1b1117;
  --idcl-card-soft: #6f495d;
  --idcl-card-line: #f2cde1;
  --idcl-font-display: 'Manrope', system-ui, sans-serif;
  --idcl-font-mono: 'JetBrains Mono', 'Consolas', monospace;
  --idcl-font-script: 'Caveat', cursive;
  font-family: 'Manrope', system-ui, sans-serif;
  position: relative;
  width: 100%;
  height: 100%;
}
.idcl-root * { box-sizing: border-box; }

.idcl-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: visible;
}

.idcl-rope {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.idcl-rail {
  position: absolute;
  top: 0;
  width: 56px;
  height: 6px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, rgba(255,255,255,0.45), rgba(84,4,46,0.92));
  border-radius: 0 0 5px 5px;
  box-shadow: 0 3px 10px rgba(45, 2, 24, 0.45);
  pointer-events: none;
}

.idcl-card {
  position: absolute;
  width: clamp(190px, 53%, 218px);
  aspect-ratio: 224 / 338;
  perspective: 1400px;
  cursor: grab;
  touch-action: none;
  user-select: none;
  transform-origin: top center;
  pointer-events: auto;
}
.idcl-card:active { cursor: grabbing; }

.idcl-flipper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
}

.idcl-face {
  position: absolute;
  inset: 0;
  border-radius: 18px;
  padding: 13px 14px 12px;
  display: flex;
  flex-direction: column;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  box-shadow:
    0 26px 48px -12px rgba(42, 2, 24, 0.62),
    0 8px 18px -6px rgba(42, 2, 24, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.85),
    inset 0 0 0 1px rgba(199, 0, 109, 0.14);
}
.idcl-face::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0%, transparent 26%),
    radial-gradient(rgba(140, 15, 82, 0.05) 1px, transparent 1.3px) 0 0 / 3px 3px;
}
.idcl-face::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  background: radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.65), transparent 42%);
  mix-blend-mode: overlay;
  opacity: 0;
  transition: opacity 0.25s ease;
}
.idcl-card.idcl-hovering .idcl-face::after { opacity: 1; }

.idcl-front {
  background: linear-gradient(165deg, var(--idcl-card) 0%, var(--idcl-card-2) 100%);
  align-items: stretch;
  text-align: left;
}
.idcl-back {
  background: linear-gradient(165deg, var(--idcl-card-2) 0%, var(--idcl-card) 100%);
  transform: rotateY(180deg);
}

.idcl-holo {
  position: absolute;
  top: 14px;
  bottom: 14px;
  right: 5px;
  width: 5px;
  border-radius: 5px;
  background: repeating-linear-gradient(
    130deg,
    #fce7f3 0%,
    #f9a8d4 16%,
    #e879b9 32%,
    #fdf2f8 48%,
    #f472b6 64%
  );
  background-size: 220% 220%;
  animation: idcl-foil 6s linear infinite;
  box-shadow: inset 0 0 0 1px rgba(199, 0, 109, 0.12);
}
@keyframes idcl-foil { to { background-position: 220% 0%; } }
@media (prefers-reduced-motion: reduce) { .idcl-holo { animation: none; } }

.idcl-hole {
  width: 30px;
  height: 8px;
  background: #2b061a;
  border-radius: 5px;
  margin: 0 auto 10px;
  flex-shrink: 0;
  opacity: 0.85;
}

.idcl-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.idcl-brand {
  display: flex;
  align-items: center;
  gap: 6px;
}
.idcl-brand-logo {
  width: 22px;
  height: 22px;
  object-fit: contain;
  display: block;
}
.idcl-brand-text {
  display: flex;
  flex-direction: column;
}
.idcl-brand-text b {
  font-family: var(--idcl-font-display);
  font-weight: 800;
  font-size: 12px;
  letter-spacing: -0.01em;
  color: var(--idcl-card-ink);
  line-height: 1.1;
}
.idcl-brand-text small {
  font-family: var(--idcl-font-mono);
  font-size: 6.5px;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--idcl-accent);
  font-weight: 700;
}

.idcl-exam-chip {
  font-family: var(--idcl-font-mono);
  font-size: 7.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #ffffff;
  background: linear-gradient(135deg, #e11d88 0%, #9d0b5a 100%);
  padding: 4px 8px;
  border-radius: 999px;
  white-space: nowrap;
}

.idcl-photo {
  position: relative;
  width: 100%;
  height: 86px;
  border-radius: 11px;
  background: linear-gradient(145deg, #3f0625 0%, #7d0a48 52%, #b8126d 100%);
  overflow: hidden;
  margin-bottom: 12px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14), inset 0 2px 8px rgba(28, 2, 16, 0.35);
}
.idcl-photo-avatar {
  width: 54px;
  height: 54px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(32, 2, 18, 0.32);
}
.idcl-photo-avatar img {
  width: 38px;
  height: 38px;
  object-fit: contain;
}
.idcl-verified {
  position: absolute;
  right: 8px;
  bottom: 8px;
  width: 21px;
  height: 21px;
  border-radius: 50%;
  background: linear-gradient(160deg, var(--idcl-accent-bright), var(--idcl-accent-dim));
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35), 0 0 0 2.5px #fffafc;
}
.idcl-verified svg { width: 11px; height: 11px; }

.idcl-name {
  margin: 0 0 3px;
  font-family: var(--idcl-font-display);
  font-weight: 800;
  font-size: 17px;
  line-height: 1.2;
  color: var(--idcl-card-ink);
  letter-spacing: -0.02em;
  word-break: break-word;
}
.idcl-exam-sub {
  margin: 0 0 10px;
  font-size: 10px;
  color: var(--idcl-accent);
  font-weight: 800;
  letter-spacing: 0.09em;
  text-transform: uppercase;
}

.idcl-divider {
  width: 100%;
  height: 1px;
  background: var(--idcl-card-line);
  margin-bottom: 10px;
}

.idcl-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-family: var(--idcl-font-mono);
}
.idcl-detail-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.idcl-detail-row span {
  font-size: 7.4px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--idcl-card-soft);
}
.idcl-detail-row b {
  font-size: 9.8px;
  font-weight: 600;
  color: var(--idcl-card-ink);
  word-break: break-all;
  line-height: 1.3;
}

.idcl-footer {
  width: 100%;
  margin-top: auto;
  padding-top: 9px;
  border-top: 1px solid var(--idcl-card-line);
  text-align: center;
  font-family: var(--idcl-font-mono);
  font-size: 8px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--idcl-card-soft);
}

.idcl-stripe {
  width: 100%;
  height: 26px;
  background: repeating-linear-gradient(45deg, #2d061c, #2d061c 6px, #470a2c 6px, #470a2c 12px);
  border-radius: 4px;
  margin-bottom: 12px;
}
.idcl-barcode {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 28px;
  width: 100%;
  background: #ffffff;
  border-radius: 4px;
  padding: 0 5px;
  margin-bottom: 12px;
  overflow: hidden;
  border: 1px solid var(--idcl-card-line);
}
.idcl-barcode span { width: 2px; background: #2d061c; }

.idcl-backrow {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin-bottom: 12px;
}
.idcl-qr {
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  gap: 1px;
  width: 52px;
  height: 52px;
  background: #ffffff;
  padding: 4px;
  border-radius: 5px;
  flex-shrink: 0;
  box-shadow: 0 0 0 1px var(--idcl-card-line);
}
.idcl-qr i { background: transparent; }
.idcl-qr i.on { background: #2b061a; }

.idcl-scan {
  font-family: var(--idcl-font-mono);
  font-size: 8.2px;
  color: var(--idcl-card-soft);
  line-height: 1.45;
  text-align: left;
  min-width: 0;
}
.idcl-scan b {
  color: var(--idcl-card-ink);
  display: block;
  font-size: 9px;
  margin-bottom: 2px;
  word-break: break-word;
}
.idcl-scan span {
  display: block;
  word-break: break-all;
}

.idcl-sig {
  margin-top: auto;
  padding-top: 8px;
}
.idcl-sig .idcl-script {
  font-family: var(--idcl-font-script);
  font-size: 24px;
  color: var(--idcl-card-ink);
  line-height: 1.05;
  word-break: break-word;
}
.idcl-sig small {
  display: block;
  font-family: var(--idcl-font-mono);
  font-size: 7.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--idcl-card-soft);
  border-top: 1px solid var(--idcl-card-line);
  margin-top: 4px;
  padding-top: 4px;
}

.idcl-hint {
  position: absolute;
  left: 37.5%;
  bottom: 92px;
  transform: translateX(-50%);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(34, 3, 20, 0.56);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
  color: #fff5fa;
  padding: 6px 12px;
  border-radius: 999px;
  font-family: var(--idcl-font-mono);
  font-size: 10px;
  letter-spacing: 0.03em;
  pointer-events: none;
  opacity: 1;
  transition: opacity 0.35s ease;
  white-space: nowrap;
}
.idcl-hint.idcl-hint-hidden { opacity: 0; }
.idcl-hint svg { width: 12px; height: 12px; opacity: 0.85; flex-shrink: 0; }
`;

export function IdCardLanyard({
  name,
  email,
  exam = 'JEE Mains',
  anchorX = '37.5%',
  anchorY = 58,
  showHint = true,
  className = '',
}: IdCardLanyardProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flipperRef = useRef<HTMLDivElement>(null);
  const barcodeRef = useRef<HTMLDivElement>(null);
  const qrBackRef = useRef<HTMLDivElement>(null);
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    const id = 'idcl-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Caveat:wght@600;700&display=swap';
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    const rail = railRef.current;
    const card = cardRef.current;
    const flipper = flipperRef.current;
    const barcodeEl = barcodeRef.current;
    const qrBackEl = qrBackRef.current;
    if (!scene || !canvas || !rail || !card || !flipper || !barcodeEl || !qrBackEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    barcodeEl.innerHTML = '';
    for (let i = 0; i < 28; i++) {
      const bar = document.createElement('span');
      bar.style.height = `${(i * 37) % 100 > 40 ? 100 : 55}%`;
      barcodeEl.appendChild(bar);
    }

    qrBackEl.innerHTML = '';
    const N = 9;
    const seedOn = new Set([
      0, 1, 2, 9, 10, 11, 18, 19, 20,
      6, 7, 8, 15, 16, 17, 24, 25, 26,
      54, 55, 56, 63, 64, 65, 72, 73, 74,
    ]);
    for (let i = 0; i < N * N; i++) {
      const cell = document.createElement('i');
      if (seedOn.has(i) || (i * 928371) % 97 < 46) cell.classList.add('on');
      qrBackEl.appendChild(cell);
    }

    function resolveAnchorX() {
      const rect = scene!.getBoundingClientRect();
      const v = anchorX.trim();
      if (v.endsWith('%')) return rect.width * (parseFloat(v) / 100);
      return parseFloat(v);
    }

    const anchor = { x: resolveAnchorX(), y: anchorY };

    function resize() {
      const rect = scene!.getBoundingClientRect();
      canvas!.width = Math.max(1, rect.width);
      canvas!.height = Math.max(1, rect.height);
      anchor.x = resolveAnchorX();
      rail!.style.left = `${anchor.x}px`;
      rail!.style.top = `${anchor.y - 3}px`;
    }
    resize();

    const NUM_POINTS = 11;
    const REST_LENGTH = 62;
    const SEGMENT_LENGTH = REST_LENGTH / (NUM_POINTS - 1);
    const GRAVITY = 0.52;
    const FRICTION = 0.975;
    const CONSTRAINT_ITERATIONS = 6;
    const TAP_THRESHOLD = 7;
    const MAX_TILT = 10;

    type Pt = { x: number; y: number; oldx: number; oldy: number; pinned: boolean };
    const points: Pt[] = [];
    for (let i = 0; i < NUM_POINTS; i++) {
      const y = anchor.y + i * SEGMENT_LENGTH;
      // Subtle lateral impulse on mount so the lanyard drops in with natural pendulum swing
      const sway = i === NUM_POINTS - 1 ? 18 : 0;
      points.push({ x: anchor.x - sway * 0.5, y, oldx: anchor.x - sway, oldy: y - 1.5, pinned: i === 0 });
    }

    let dragging = false;
    let flipped = false;
    let downPos = { x: anchor.x, y: anchor.y };
    let pointer = { x: anchor.x, y: anchor.y + REST_LENGTH };
    let lastPointer = { ...pointer };
    let velocity = { x: 0, y: 0 };

    let flipTarget = 0;
    let flipCurrent = 0;
    const tiltTarget = { x: 0, y: 0 };
    const tiltCurrent = { x: 0, y: 0 };
    let mouse = { x: -9999, y: -9999 };

    function getScenePos(e: PointerEvent) {
      const rect = scene!.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function clampToScene(p: { x: number; y: number }) {
      const minX = 16;
      const maxX = Math.max(minX + 40, canvas!.width - 16);
      p.x = Math.max(minX, Math.min(maxX, p.x));
      p.y = Math.max(anchor.y + 18, Math.min(canvas!.height - 40, p.y));
      return p;
    }

    function updatePoints() {
      for (let i = 1; i < points.length; i++) {
        if (dragging && i === points.length - 1) continue;
        const p = points[i];
        const vx = (p.x - p.oldx) * FRICTION;
        const vy = (p.y - p.oldy) * FRICTION;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;
      }
    }

    function applyConstraints() {
      points[0].x = anchor.x;
      points[0].y = anchor.y;
      if (dragging) {
        const last = points[points.length - 1];
        last.x = pointer.x;
        last.y = pointer.y;
      }
      for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
        for (let i = 0; i < points.length - 1; i++) {
          const p1 = points[i];
          const p2 = points[i + 1];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          const diff = (SEGMENT_LENGTH - dist) / dist;
          const offX = dx * diff * 0.5;
          const offY = dy * diff * 0.5;
          const p1Locked = p1.pinned;
          const p2Locked = dragging && i + 1 === points.length - 1;
          if (!p1Locked) {
            p1.x -= offX;
            p1.y -= offY;
          }
          if (!p2Locked) {
            p2.x += offX;
            p2.y += offY;
          }
        }
      }
      for (let i = 1; i < points.length; i++) clampToScene(points[i]);
    }

    function drawRope() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      const path: { x: number; y: number; cx?: number; cy?: number }[] = [];
      path.push({ x: points[0].x, y: points[0].y });
      for (let i = 1; i < points.length - 1; i++) {
        const midX = (points[i].x + points[i + 1].x) / 2;
        const midY = (points[i].y + points[i + 1].y) / 2;
        path.push({ x: points[i].x, y: points[i].y, cx: midX, cy: midY });
      }
      path.push({ x: points[points.length - 1].x, y: points[points.length - 1].y });

      const strokeRibbon = (style: string, width: number) => {
        ctx!.beginPath();
        ctx!.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) {
          const p = path[i];
          if (p.cx !== undefined) ctx!.quadraticCurveTo(p.x, p.y, p.cx, p.cy as number);
          else ctx!.lineTo(p.x, p.y);
        }
        ctx!.strokeStyle = style;
        ctx!.lineWidth = width;
        ctx!.lineCap = 'round';
        ctx!.lineJoin = 'round';
        ctx!.stroke();
      };

      ctx!.save();
      ctx!.translate(2, 4);
      ctx!.globalAlpha = 0.28;
      strokeRibbon('#200212', 14);
      ctx!.restore();

      strokeRibbon('#380521', 14);
      strokeRibbon('#4e072f', 11.5);
      strokeRibbon('rgba(255, 220, 238, 0.18)', 2.5);
    }

    function drawClip() {
      ctx!.save();
      ctx!.translate(anchor.x, anchor.y - 2);
      const g = ctx!.createLinearGradient(-10, -8, 10, 8);
      g.addColorStop(0, '#fff4fa');
      g.addColorStop(0.5, '#f2bdd8');
      g.addColorStop(1, '#c97da6');
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.roundRect(-10, -8, 20, 14, 4);
      ctx!.fill();
      ctx!.strokeStyle = 'rgba(78, 7, 47, 0.35)';
      ctx!.lineWidth = 1;
      ctx!.stroke();
      ctx!.fillStyle = '#4e072f';
      ctx!.beginPath();
      ctx!.arc(0, -1, 2, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.restore();
    }

    function positionCard() {
      const last = points[points.length - 1];
      const prev = points[points.length - 2];
      const angle = Math.atan2(last.y - prev.y, last.x - prev.x) - Math.PI / 2;
      card!.style.left = `${last.x - card!.offsetWidth / 2}px`;
      card!.style.top = `${last.y}px`;
      card!.style.transform = `rotate(${angle}rad)`;
    }

    function updateTiltAndSheen() {
      flipCurrent += (flipTarget - flipCurrent) * 0.16;

      const hovering = !dragging && mouse.x > -1000;
      if (hovering) {
        const cx = card!.offsetLeft + card!.offsetWidth / 2;
        const cy = card!.offsetTop + card!.offsetHeight / 2;
        const dx = Math.max(-1, Math.min(1, (mouse.x - cx) / (card!.offsetWidth / 2)));
        const dy = Math.max(-1, Math.min(1, (mouse.y - cy) / (card!.offsetHeight / 2)));
        tiltTarget.y = dx * MAX_TILT;
        tiltTarget.x = -dy * MAX_TILT;

        const mx = Math.max(0, Math.min(100, ((mouse.x - card!.offsetLeft) / card!.offsetWidth) * 100));
        const my = Math.max(0, Math.min(100, ((mouse.y - card!.offsetTop) / card!.offsetHeight) * 100));
        card!.style.setProperty('--mx', `${mx}%`);
        card!.style.setProperty('--my', `${my}%`);
        card!.classList.add('idcl-hovering');
      } else {
        tiltTarget.x = 0;
        tiltTarget.y = 0;
        card!.classList.remove('idcl-hovering');
      }

      tiltCurrent.x += (tiltTarget.x - tiltCurrent.x) * 0.12;
      tiltCurrent.y += (tiltTarget.y - tiltCurrent.y) * 0.12;

      flipper!.style.transform = `rotateY(${flipCurrent + tiltCurrent.y}deg) rotateX(${tiltCurrent.x}deg)`;
    }

    let raf = 0;
    function loop() {
      updatePoints();
      applyConstraints();
      drawRope();
      drawClip();
      positionCard();
      updateTiltAndSheen();
      raf = requestAnimationFrame(loop);
    }

    const onCardDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      setInteracted(true);
      card!.setPointerCapture(e.pointerId);
      const pos = clampToScene(getScenePos(e));
      pointer = pos;
      lastPointer = pos;
      downPos = pos;
    };

    const onWindowMove = (e: PointerEvent) => {
      mouse = getScenePos(e);
      if (!dragging) return;
      const pos = clampToScene(mouse);
      velocity.x = pos.x - lastPointer.x;
      velocity.y = pos.y - lastPointer.y;
      lastPointer = pos;
      pointer = pos;
    };

    const onWindowUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      const pos = getScenePos(e);
      const dist = Math.hypot(pos.x - downPos.x, pos.y - downPos.y);
      if (dist < TAP_THRESHOLD) {
        flipped = !flipped;
        flipTarget = flipped ? 180 : 0;
        const last = points[points.length - 1];
        last.oldx = last.x;
        last.oldy = last.y;
        return;
      }
      const last = points[points.length - 1];
      last.oldx = last.x - velocity.x;
      last.oldy = last.y - velocity.y;
    };

    const onResize = () => resize();
    const onPointerOut = (e: PointerEvent) => {
      if (e.relatedTarget === null) mouse = { x: -9999, y: -9999 };
    };

    card.addEventListener('pointerdown', onCardDown);
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerout', onPointerOut);

    loop();

    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener('pointerdown', onCardDown);
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerout', onPointerOut);
    };
  }, [anchorX, anchorY]);

  return (
    <div className={`idcl-root ${className}`}>
      <style>{ID_CARD_CSS}</style>

      <div className="idcl-stage" ref={sceneRef}>
        <canvas className="idcl-rope" ref={canvasRef} />
        <div className="idcl-rail" ref={railRef} />

        <div className="idcl-card" ref={cardRef}>
          <div className="idcl-flipper" ref={flipperRef}>
            <div className="idcl-face idcl-front">
              <div className="idcl-hole" />
              <div className="idcl-holo" />

              <div className="idcl-header">
                <div className="idcl-brand">
                  <img src="/rankup-logo.png" alt="" className="idcl-brand-logo" />
                  <div className="idcl-brand-text">
                    <b>RankUp</b>
                    <small>{exam}</small>
                  </div>
                </div>
                <span className="idcl-exam-chip">{exam}</span>
              </div>

              <div className="idcl-photo">
                <div className="idcl-photo-avatar">
                  <img src="/rankup-logo.png" alt="RankUp Aspirant" />
                </div>
                <span className="idcl-verified" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12l5 5L20 6" />
                  </svg>
                </span>
              </div>

              <h2 className="idcl-name">{name}</h2>
              <p className="idcl-exam-sub">{exam}</p>
              <div className="idcl-divider" />

              <div className="idcl-details">
                <div className="idcl-detail-row">
                  <span>Email Address</span>
                  <b>{email}</b>
                </div>
                <div className="idcl-detail-row">
                  <span>Target Exam</span>
                  <b>{exam}</b>
                </div>
              </div>

              <div className="idcl-footer">RankUp Aspirant Pass</div>
            </div>

            <div className="idcl-face idcl-back">
              <div className="idcl-hole" />
              <div className="idcl-holo" />
              <div className="idcl-stripe" />
              <div className="idcl-barcode" ref={barcodeRef} />

              <div className="idcl-backrow">
                <div className="idcl-qr" ref={qrBackRef} />
                <div className="idcl-scan">
                  <b>{name}</b>
                  <span>{email}</span>
                  <span>{exam}</span>
                </div>
              </div>

              <div className="idcl-sig">
                <div className="idcl-script">{name}</div>
                <small>{exam} Aspirant</small>
              </div>
            </div>
          </div>
        </div>

        {showHint && (
          <div className={`idcl-hint ${interacted ? 'idcl-hint-hidden' : ''}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4" />
            </svg>
            Drag to swing · Tap to flip
          </div>
        )}
      </div>
    </div>
  );
}

export default IdCardLanyard;
