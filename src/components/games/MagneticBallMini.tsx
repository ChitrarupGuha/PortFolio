import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';
import { clampDtScale, roundedRectPath } from '../../utils/gameHelpers';

interface MagneticBallMiniProps {
  muted: boolean;
  resetSignal: number;
}

const W = 640;
const H = 360;

export default function MagneticBallMini({ muted, resetSignal }: MagneticBallMiniProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [polarity, setPolarity] = useState<'attract' | 'repel'>('attract');
  const [switchActive, setSwitchActive] = useState(false);
  const [coreCollected, setCoreCollected] = useState(false);
  const [goalReached, setGoalReached] = useState(false);
  const [elapsedSec, setElapsedSec] = useState('0.0');
  const [localReset, setLocalReset] = useState(0);

  const polarityRef = useRef<'attract' | 'repel'>('attract');
  const uiPolarityRef = useRef<'attract' | 'repel'>('attract');
  const pointerRef = useRef({ x: W * 0.5, y: H * 0.4, down: false });
  const mutedRef = useRef(muted);

  useEffect(() => {
    uiPolarityRef.current = polarity;
    polarityRef.current = polarity;
  }, [polarity]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ball = { x: 110, y: 240, vx: 0, vy: 0, r: 15 };
    const crate = { x: 260, y: 276, vx: 0, w: 40, h: 40 };
    const floorY = 316;
    const switchZone = { x: 400, w: 56 };
    const bonusCore = { x: 325, y: 120, r: 12, collected: false };
    const goal = { x: 562, y: 266, r: 24 };

    let prevSwitch = false;
    let won = false;
    let elapsedMs = 0;
    let lastSecTick = 0;
    pointerRef.current.down = false;
    setSwitchActive(false);
    setCoreCollected(false);
    setGoalReached(false);
    setElapsedSec('0.0');

    const getCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
        y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
      };
    };

    const onDown = (e: PointerEvent) => {
      const pt = getCoords(e.clientX, e.clientY);
      pointerRef.current = { x: pt.x, y: pt.y, down: true };
      polarityRef.current = e.button === 2 ? 'repel' : uiPolarityRef.current;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
    };
    const onMove = (e: PointerEvent) => {
      const pt = getCoords(e.clientX, e.clientY);
      pointerRef.current.x = pt.x;
      pointerRef.current.y = pt.y;
    };
    const onUp = (e?: PointerEvent) => {
      pointerRef.current.down = false;
      polarityRef.current = uiPolarityRef.current;
      if (e) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };
    const onCtx = (e: MouseEvent) => e.preventDefault();
    const onBlur = () => onUp();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setPolarity((p) => (p === 'attract' ? 'repel' : 'attract'));
      }
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', onCtx);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);

    let rafId = 0;
    let lastNow = performance.now();

    const loop = (now: number) => {
      const frameMs = Math.min(50, Math.max(1, now - lastNow));
      const dt = clampDtScale(frameMs);
      lastNow = now;
      if (!won) {
        elapsedMs += frameMs;
        if (now - lastSecTick > 100) {
          lastSecTick = now;
          setElapsedSec((elapsedMs / 1000).toFixed(1));
        }
      }

      // Gravity & magnetic pull/push
      ball.vy += 0.34 * dt;
      if (pointerRef.current.down && !won) {
        const dx = pointerRef.current.x - ball.x;
        const dy = pointerRef.current.y - ball.y;
        const dist = Math.max(36, Math.hypot(dx, dy));
        const sign = polarityRef.current === 'attract' ? 1 : -1;
        const force = Math.min(1.05, 110 / dist) * 0.72 * sign * dt;
        ball.vx += (dx / dist) * force;
        ball.vy += (dy / dist) * force;
      }

      const damping = Math.pow(0.985, dt);
      ball.vx *= damping;
      ball.vy *= damping;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Walls
      if (ball.x - ball.r < 16) {
        ball.x = 16 + ball.r;
        ball.vx *= -0.58;
      }
      if (ball.x + ball.r > W - 16) {
        ball.x = W - 16 - ball.r;
        ball.vx *= -0.58;
      }
      if (ball.y - ball.r < 16) {
        ball.y = 16 + ball.r;
        ball.vy *= -0.58;
      }
      if (ball.y + ball.r > floorY) {
        ball.y = floorY - ball.r;
        ball.vy *= -0.45;
        ball.vx *= Math.pow(0.96, dt);
      }

      // Crate push physics
      const closestX = Math.max(crate.x, Math.min(ball.x, crate.x + crate.w));
      const closestY = Math.max(crate.y, Math.min(ball.y, crate.y + crate.h));
      const cdx = ball.x - closestX;
      const cdy = ball.y - closestY;
      const cdist = Math.hypot(cdx, cdy);
      if (cdist < ball.r) {
        if (Math.abs(cdx) >= Math.abs(cdy)) {
          crate.vx += ball.vx * 0.45;
          ball.x += (cdx >= 0 ? 1 : -1) * (ball.r - cdist);
          ball.vx *= -0.35;
        } else {
          ball.y += (cdy >= 0 ? 1 : -1) * (ball.r - cdist);
          ball.vy *= -0.35;
        }
      }

      crate.vx *= Math.pow(0.88, dt);
      crate.x = Math.max(24, Math.min(W - crate.w - 92, crate.x + crate.vx * dt));

      const pressed = crate.x + crate.w > switchZone.x && crate.x < switchZone.x + switchZone.w;
      if (pressed !== prevSwitch) {
        prevSwitch = pressed;
        setSwitchActive(pressed);
        playTone(pressed ? 520 : 240, 0.09, 'triangle', 0.05, mutedRef.current);
      }

      if (!bonusCore.collected && !won && Math.hypot(ball.x - bonusCore.x, ball.y - bonusCore.y) < ball.r + bonusCore.r + 3) {
        bonusCore.collected = true;
        setCoreCollected(true);
        playSuccessChime(mutedRef.current);
      }

      if (pressed && !won && Math.hypot(ball.x - goal.x, ball.y - goal.y) < ball.r + goal.r - 4) {
        won = true;
        setGoalReached(true);
        playSuccessChime(mutedRef.current);
      }

      // Render
      ctx.fillStyle = '#090e14';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Walls & floor
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(0, floorY, W, H - floorY);
      ctx.fillRect(0, 0, 16, H);
      ctx.fillRect(W - 16, 0, 16, H);
      ctx.fillRect(0, 0, W, 16);

      // Floor switch
      ctx.fillStyle = pressed ? '#32c766' : '#64748b';
      ctx.fillRect(switchZone.x, floorY - (pressed ? 3 : 7), switchZone.w, pressed ? 3 : 7);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SWITCH', switchZone.x + switchZone.w / 2, floorY + 20);

      // Goal portal
      ctx.save();
      ctx.strokeStyle = pressed ? '#32c766' : '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(goal.x, goal.y, goal.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = pressed ? 'rgba(50, 199, 102, 0.28)' : 'rgba(71, 85, 105, 0.14)';
      ctx.fill();
      ctx.fillStyle = pressed ? '#86efac' : '#94a3b8';
      ctx.font = 'bold 10px "IBM Plex Mono", monospace';
      ctx.fillText(pressed ? 'GOAL' : 'LOCK', goal.x, goal.y + 3);
      ctx.restore();

      // Bonus Energy Core
      if (!bonusCore.collected) {
        const pulse = Math.sin(now * 0.005) * 2.5;
        ctx.save();
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 14;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bonusCore.x, bonusCore.y, bonusCore.r + pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(bonusCore.x, bonusCore.y, bonusCore.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tether line when holding pointer
      if (pointerRef.current.down && !won) {
        const isAttract = polarityRef.current === 'attract';
        ctx.save();
        ctx.strokeStyle = isAttract ? '#38bdf8' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(pointerRef.current.x, pointerRef.current.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(pointerRef.current.x, pointerRef.current.y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Orange crate
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 2;
      roundedRectPath(ctx, crate.x, crate.y, crate.w, crate.h, 5);
      ctx.fill();
      ctx.stroke();

      // Magnetic cyan sphere
      ctx.save();
      const grad = ctx.createRadialGradient(ball.x - 5, ball.y - 5, 2, ball.x, ball.y, ball.r);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.5, '#38bdf8');
      grad.addColorStop(1, '#0284c7');
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (won) {
        ctx.fillStyle = 'rgba(9, 14, 20, 0.8)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 24px "Space Grotesk", sans-serif';
        ctx.fillText('Chamber Solved!', W / 2, H / 2 - 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.fillText('Open Full Game above for all physics puzzles.', W / 2, H / 2 + 16);
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('contextmenu', onCtx);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [resetSignal, localReset]);

  return (
    <div data-testid="magnetic-ball-stage" data-polarity={polarity} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E3EBE6] dark:bg-[#112018]">
          <button
            type="button"
            onClick={() => setPolarity('attract')}
            aria-pressed={polarity === 'attract'}
            className={`px-3 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer touch-manipulation ${
              polarity === 'attract'
                ? 'bg-white dark:bg-[#060B08] text-[#0284C7] dark:text-[#38BDF8]'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            Attract
          </button>
          <button
            type="button"
            onClick={() => setPolarity('repel')}
            aria-pressed={polarity === 'repel'}
            className={`px-3 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer touch-manipulation ${
              polarity === 'repel'
                ? 'bg-white dark:bg-[#060B08] text-[#E11D48] dark:text-[#FB7185]'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            Repel
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
          <span>
            Core <strong className={coreCollected ? 'text-[#B45309] dark:text-[#FBBF24]' : ''}>{coreCollected ? '1/1' : '0/1'}</strong>
          </span>
          <span>
            Time <strong className="text-[#0F1714] dark:text-white">{elapsedSec}s</strong>
          </span>
          <span>
            {goalReached
              ? 'Solved!'
              : switchActive
                ? 'Unlocked — Pull orb to Goal'
                : 'Push crate onto switch'}
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#0F1714]/15 dark:border-[#32C766]/25 bg-[#090e14]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full h-auto block cursor-crosshair touch-none"
        />
      </div>

      <div className="flex md:hidden [@media(pointer:coarse)]:flex items-center justify-between gap-2 text-xs font-mono">
        <button
          type="button"
          onClick={() => setPolarity((p) => (p === 'attract' ? 'repel' : 'attract'))}
          className={`flex-1 py-2.5 rounded-lg border font-semibold touch-manipulation select-none ${
            polarity === 'attract'
              ? 'bg-[#0284C7]/15 border-[#38BDF8]/50 text-[#0284C7] dark:text-[#38BDF8]'
              : 'bg-[#E11D48]/15 border-[#FB7185]/50 text-[#E11D48] dark:text-[#FB7185]'
          }`}
        >
          Mode: {polarity === 'attract' ? 'ATTRACT (Pull)' : 'REPEL (Push)'} · Tap to Swap
        </button>
      </div>

      {goalReached && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setLocalReset((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#059669] dark:bg-[#32C766] text-white dark:text-[#060B08] cursor-pointer touch-manipulation"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      )}
    </div>
  );
}
