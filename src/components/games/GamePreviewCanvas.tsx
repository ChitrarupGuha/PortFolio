import { useEffect, useRef } from 'react';
import type { PlayableGameId } from '../../data/portfolioData';
import { roundedRectPath } from '../../utils/gameHelpers';

interface GamePreviewCanvasProps {
  gameId: PlayableGameId;
}

export default function GamePreviewCanvas({ gameId }: GamePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let isVisible = false;
    let w = 320;
    let h = 240;

    const syncSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      w = Math.max(200, Math.round(rect.width));
      h = Math.max(150, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const drawGrid = (step: number, stroke: string) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    };

    // 1. Prism Light 2.0 preview
    const drawPrismLight = (t: number) => {
      ctx.fillStyle = '#070d14';
      ctx.fillRect(0, 0, w, h);
      drawGrid(Math.max(24, Math.round(w / 11)), 'rgba(56, 189, 248, 0.07)');

      const ex = w * 0.14;
      const ey = h * 0.68;
      const m1x = w * 0.44;
      const m1y = h * 0.68;
      const px = w * 0.44;
      const py = h * 0.30;
      const tx1 = w * 0.84;
      const ty1 = h * 0.30;
      const tx2 = w * 0.78;
      const ty2 = h * 0.66;

      // Ambient subtle beam glow pulse
      const pulse = 0.75 + Math.sin(t * 2.8) * 0.25;

      // Emitter -> Mirror -> Prism -> Targets
      const drawBeam = (x1: number, y1: number, x2: number, y2: number, color: string, lw = 2.6) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw * 2.4;
        ctx.globalAlpha = 0.18 * pulse;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.globalAlpha = 0.95;
        ctx.lineWidth = lw;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      };

      drawBeam(ex, ey, m1x, m1y, '#f8fafc', 2.4);
      drawBeam(m1x, m1y, px, py, '#32c766', 2.6);
      drawBeam(px, py, tx1, ty1, '#38bdf8', 2.5);
      drawBeam(px, py, tx2, ty2, '#fb7185', 2.2);

      // Moving photon packets
      const f = (t * 0.55) % 1;
      const drawPhoton = (x1: number, y1: number, x2: number, y2: number, color: string, offset: number) => {
        const p = (f + offset) % 1;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p, 3.2, 0, Math.PI * 2);
        ctx.fill();
      };
      drawPhoton(ex, ey, m1x, m1y, '#ffffff', 0);
      drawPhoton(m1x, m1y, px, py, '#86efac', 0.3);
      drawPhoton(px, py, tx1, ty1, '#bae6fd', 0.6);
      drawPhoton(px, py, tx2, ty2, '#fecdd3', 0.1);

      // Emitter block
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.8;
      roundedRectPath(ctx, ex - 14, ey - 14, 28, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ex + 10, ey, 4, 0, Math.PI * 2);
      ctx.fill();

      // Mirror "/" with subtle angle shimmer
      const wobble = Math.sin(t * 1.1) * 0.04;
      ctx.save();
      ctx.translate(m1x, m1y);
      ctx.rotate(-Math.PI / 4 + wobble);
      ctx.fillStyle = '#cbd5e1';
      ctx.shadowColor = '#32c766';
      ctx.shadowBlur = 8;
      ctx.fillRect(-18, -3, 36, 6);
      ctx.restore();

      // Prism triangle
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(18, 13);
      ctx.lineTo(-18, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Target nodes
      const drawTarget = (x: number, y: number, color: string) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 12 + Math.sin(t * 3.2) * 1.8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawTarget(tx1, ty1, '#38bdf8');
      drawTarget(tx2, ty2, '#fb7185');
    };

    // 2. Memory Match Pro preview
    const drawMemoryMatch = (t: number) => {
      ctx.fillStyle = '#090e1a';
      ctx.fillRect(0, 0, w, h);

      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.6);
      grad.addColorStop(0, 'rgba(50, 199, 102, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cols = 4;
      const rows = 3;
      const gap = 10;
      const padX = w * 0.14;
      const padY = h * 0.15;
      const cw = (w - padX * 2 - gap * (cols - 1)) / cols;
      const ch = (h - padY * 2 - gap * (rows - 1)) / rows;

      const matched = [
        [0, 0], [2, 1], // pair 1 emerald diamond
        [1, 2], [3, 0], // pair 2 cyan bolt
      ];
      const colors = ['#32c766', '#32c766', '#38bdf8', '#38bdf8'];
      const glyphs = ['◆', '◆', '★', '★'];

      const activeFlipIdx = Math.floor(t * 0.9) % (cols * rows);
      const flipFrac = Math.sin(((t * 0.9) % 1) * Math.PI);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * (cw + gap);
          const y = padY + r * (ch + gap);
          const idx = r * cols + c;
          const matchIndex = matched.findIndex(([mc, mr]) => mc === c && mr === r);
          const isMatched = matchIndex !== -1;
          const isFlipping = idx === activeFlipIdx && !isMatched;
          const scaleX = isFlipping ? Math.max(0.08, Math.abs(Math.cos(flipFrac * Math.PI))) : 1;
          const showFront = isMatched || (isFlipping && flipFrac > 0.5);

          ctx.save();
          ctx.translate(x + cw / 2, y + ch / 2);
          ctx.scale(scaleX, 1);

          if (showFront) {
            ctx.fillStyle = isMatched ? 'rgba(16, 40, 28, 0.95)' : '#1e293b';
            ctx.strokeStyle = isMatched ? colors[matchIndex] : '#60a5fa';
            ctx.lineWidth = 1.6;
            roundedRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 8);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isMatched ? colors[matchIndex] : '#e2e8f0';
            ctx.font = `bold ${Math.round(Math.min(cw, ch) * 0.44)}px "Space Grotesk", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isMatched ? glyphs[matchIndex] : '●', 0, 1);
          } else {
            ctx.fillStyle = '#111c2d';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = 1.2;
            roundedRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 8);
            ctx.fill();
            ctx.stroke();

            // Subtle card-back cross diamond
            ctx.strokeStyle = 'rgba(50, 199, 102, 0.25)';
            ctx.beginPath();
            ctx.moveTo(0, -ch * 0.16);
            ctx.lineTo(cw * 0.14, 0);
            ctx.lineTo(0, ch * 0.16);
            ctx.lineTo(-cw * 0.14, 0);
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    };

    // 3. Wind Tunnel Lab preview
    const drawWindTunnel = (t: number) => {
      ctx.fillStyle = '#071112';
      ctx.fillRect(0, 0, w, h);
      drawGrid(Math.max(28, Math.round(w / 10)), 'rgba(16, 185, 129, 0.05)');

      const cx = w * 0.46;
      const cy = h * 0.5;
      const chord = w * 0.42;

      // Streamlines curving around airfoil
      const lineCount = 11;
      for (let i = 0; i < lineCount; i++) {
        const baseY = (h / (lineCount + 1)) * (i + 1);
        const distFromMid = baseY - cy;
        const absDist = Math.abs(distFromMid);
        const influence = Math.exp(-(absDist * absDist) / (h * h * 0.055));

        ctx.strokeStyle = i < lineCount / 2 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(50, 199, 102, 0.72)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const dx = x - cx;
          const wake = Math.exp(-(dx * dx) / (chord * chord * 0.34));
          const push = (distFromMid >= 0 ? 1 : -1) * influence * wake * h * 0.18;
          const ripple = dx > chord * 0.3 ? Math.sin(x * 0.07 - t * 5.2 + i) * influence * 3.5 : 0;
          const y = baseY + push + ripple;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Moving smoke pulse dot along streamline
        const px = ((t * (95 + i * 4) + i * 53) % (w + 30)) - 15;
        const pdx = px - cx;
        const pwake = Math.exp(-(pdx * pdx) / (chord * chord * 0.34));
        const py =
          baseY +
          (distFromMid >= 0 ? 1 : -1) * influence * pwake * h * 0.18 +
          (pdx > chord * 0.3 ? Math.sin(px * 0.07 - t * 5.2 + i) * influence * 3.5 : 0);
        ctx.fillStyle = '#e2f9ed';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sleek symmetric-cambered airfoil
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#32c766';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-chord * 0.45, 0);
      ctx.bezierCurveTo(-chord * 0.35, -h * 0.14, chord * 0.08, -h * 0.11, chord * 0.55, 0);
      ctx.bezierCurveTo(chord * 0.08, h * 0.06, -chord * 0.35, h * 0.08, -chord * 0.45, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    // 4. 404: Bug Hunter preview
    const drawBugHunter = (t: number) => {
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, w, h);
      drawGrid(28, 'rgba(30, 64, 175, 0.22)');

      // Motherboard platforms
      const floorY = h * 0.78;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(w, floorY);
      ctx.stroke();

      // Elevated shelf
      const sx = w * 0.38;
      const sy = h * 0.54;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, sy, w * 0.28, 12);
      ctx.strokeStyle = '#32c766';
      ctx.strokeRect(sx, sy, w * 0.28, 12);

      // Exit portal door
      const dx = w * 0.80;
      const dy = floorY - 46;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.fillRect(dx, dy, 30, 46);
      ctx.strokeRect(dx, dy, 30, 46);

      // Floating break; token
      const bob = Math.sin(t * 3.5) * 4;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.strokeStyle = '#34d399';
      roundedRectPath(ctx, w * 0.43, sy - 34 + bob, 54, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('break;', w * 0.43 + 27, sy - 23 + bob);

      // Red spike glitch hazard
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < 3; i++) {
        const bx = w * 0.50 + i * 16;
        ctx.beginPath();
        ctx.moveTo(bx, floorY);
        ctx.lineTo(bx + 8, floorY - 14);
        ctx.lineTo(bx + 16, floorY);
        ctx.closePath();
        ctx.fill();
      }

      // Byte cyan AI square hopping
      const hopPhase = (t * 0.95) % 1;
      const bx = w * 0.14 + Math.sin(t * 1.1) * (w * 0.08);
      const jump = hopPhase < 0.45 ? Math.sin((hopPhase / 0.45) * Math.PI) * 38 : 0;
      const by = floorY - 26 - jump;
      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(bx, by, 24, 26);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#070b14';
      ctx.fillRect(bx + 6, by + 7, 4, 4);
      ctx.fillRect(bx + 14, by + 7, 4, 4);
      ctx.restore();

      // Subtle scanline glitch flicker
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      const syLine = (t * 48) % h;
      ctx.fillRect(0, syLine, w, 2);
    };

    // 5. Gravity Flip preview
    const drawGravityFlip = (t: number) => {
      ctx.fillStyle = '#090f18';
      ctx.fillRect(0, 0, w, h);

      const ceilY = h * 0.18;
      const floorY = h * 0.82;

      // Top & bottom neon rails
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, ceilY);
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, ceilY);
      ctx.lineTo(w, ceilY);
      ctx.moveTo(0, floorY);
      ctx.lineTo(w, floorY);
      ctx.stroke();

      // Spikes ceiling & floor
      ctx.fillStyle = '#f43f5e';
      for (let i = 0; i < 4; i++) {
        const fx = w * 0.34 + i * 16;
        ctx.beginPath();
        ctx.moveTo(fx, floorY);
        ctx.lineTo(fx + 8, floorY - 14);
        ctx.lineTo(fx + 16, floorY);
        ctx.closePath();
        ctx.fill();

        const cx = w * 0.56 + i * 16;
        ctx.beginPath();
        ctx.moveTo(cx, ceilY);
        ctx.lineTo(cx + 8, ceilY + 14);
        ctx.lineTo(cx + 16, ceilY);
        ctx.closePath();
        ctx.fill();
      }

      // Golden key
      const kx = w * 0.54;
      const ky = h * 0.5 + Math.sin(t * 3.1) * 5;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(kx, ky, 7, 0, Math.PI * 2);
      ctx.moveTo(kx + 7, ky);
      ctx.lineTo(kx + 18, ky);
      ctx.stroke();

      // Emerald exit portal
      const ex = w * 0.84;
      const ey = h * 0.5;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.strokeStyle = '#32c766';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, t * 2, t * 2 + Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = 'rgba(50, 199, 102, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cyan gravity-flipping cube
      const cycle = Math.sin(t * 1.6);
      const yFrac = cycle > 0 ? 1 - Math.min(1, cycle * 2.2) : Math.min(1, -cycle * 2.2);
      const cubeSize = 24;
      const cubeX = w * 0.22;
      const cubeY = ceilY + 4 + yFrac * (floorY - ceilY - cubeSize - 8);

      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#22d3ee';
      roundedRectPath(ctx, cubeX, cubeY, cubeSize, cubeSize, 4);
      ctx.fill();
      ctx.restore();

      // Subtle motion trail ticks
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cubeX + cubeSize / 2, ceilY + 6);
      ctx.lineTo(cubeX + cubeSize / 2, floorY - 6);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // 6. Magnetic Ball preview
    const drawMagneticBall = (t: number) => {
      ctx.fillStyle = '#090e14';
      ctx.fillRect(0, 0, w, h);
      drawGrid(26, 'rgba(148, 163, 184, 0.06)');

      const magnetX = w * 0.56;
      const magnetY = h * 0.26;
      const orbX = w * 0.32 + Math.sin(t * 1.7) * (w * 0.14);
      const orbY = h * 0.54 + Math.cos(t * 1.7) * (h * 0.12);

      // Dashed magnetic tether
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 28;
      ctx.beginPath();
      ctx.moveTo(orbX, orbY);
      ctx.lineTo(magnetX, magnetY);
      ctx.stroke();
      ctx.restore();

      // Expanding field ring from magnet node
      const r = 14 + ((t * 26) % 34);
      ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - (r - 14) / 34) * 0.45})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(magnetX, magnetY, r, 0, Math.PI * 2);
      ctx.stroke();

      // Magnet anchor node
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(magnetX, magnetY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Floor & orange crate + switch
      const floorY = h * 0.78;
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, floorY, w, h - floorY);

      ctx.fillStyle = '#32c766';
      ctx.fillRect(w * 0.64, floorY - 5, 36, 5);

      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 1.6;
      roundedRectPath(ctx, w * 0.68, floorY - 30, 26, 26, 4);
      ctx.fill();
      ctx.stroke();

      // Glowing cyan magnetic sphere
      ctx.save();
      const grad = ctx.createRadialGradient(orbX - 4, orbY - 4, 2, orbX, orbY, 14);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.5, '#38bdf8');
      grad.addColorStop(1, '#0284c7');
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // 7. Minimalist Canvas Snake preview
    const drawSnake = (t: number) => {
      ctx.fillStyle = '#060c09';
      ctx.fillRect(0, 0, w, h);

      const cols = 14;
      const rows = 10;
      const cw = w / cols;
      const ch = h / rows;

      ctx.strokeStyle = 'rgba(50, 199, 102, 0.08)';
      ctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cw, 0);
        ctx.lineTo(c * cw, h);
        ctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * ch);
        ctx.lineTo(w, r * ch);
        ctx.stroke();
      }

      // Perimeter loop path around grid
      const path: Array<[number, number]> = [
        [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2], [9, 2],
        [9, 3], [9, 4], [9, 5], [9, 6], [9, 7],
        [8, 7], [7, 7], [6, 7], [5, 7], [4, 7], [3, 7], [2, 7],
        [2, 6], [2, 5], [2, 4], [2, 3],
      ];

      const headIdx = Math.floor(t * 5.2) % path.length;
      const length = 7;

      // Food pellet ahead of snake
      const foodCell = path[(headIdx + 5) % path.length];
      ctx.save();
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc((foodCell[0] + 0.5) * cw, (foodCell[1] + 0.5) * ch, Math.min(cw, ch) * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (let i = length - 1; i >= 0; i--) {
        const idx = (headIdx - i + path.length) % path.length;
        const [gc, gr] = path[idx];
        const alpha = i === 0 ? 1 : 0.9 - (i / length) * 0.55;
        ctx.fillStyle = i === 0 ? '#4ade80' : `rgba(50, 199, 102, ${alpha.toFixed(2)})`;
        const pad = 2.5;
        roundedRectPath(ctx, gc * cw + pad, gr * ch + pad, cw - pad * 2, ch - pad * 2, 4);
        ctx.fill();
      }
    };

    const renderFrame = (timeSec: number) => {
      switch (gameId) {
        case 'prism-light':
          drawPrismLight(timeSec);
          break;
        case 'memory-match':
          drawMemoryMatch(timeSec);
          break;
        case 'wind-tunnel':
          drawWindTunnel(timeSec);
          break;
        case 'bug-hunter':
          drawBugHunter(timeSec);
          break;
        case 'gravity-flip':
          drawGravityFlip(timeSec);
          break;
        case 'magnetic-ball':
          drawMagneticBall(timeSec);
          break;
        case 'canvas-snake':
          drawSnake(timeSec);
          break;
      }
    };

    renderFrame(1.4);

    if (prefersReduced) {
      return () => {
        ro.disconnect();
      };
    }

    const start = performance.now();
    const loop = (now: number) => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      renderFrame((now - start) * 0.001);
      rafId = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (rafId || !isVisible || document.hidden) return;
      rafId = requestAnimationFrame(loop);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((e) => e.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [gameId]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-full block select-none"
    />
  );
}
