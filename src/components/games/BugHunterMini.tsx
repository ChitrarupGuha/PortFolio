import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';
import { clampDtScale, roundedRectPath } from '../../utils/gameHelpers';

interface BugHunterMiniProps {
  muted: boolean;
  resetSignal: number;
}

const LOGICAL_W = 640;
const LOGICAL_H = 340;

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PLATFORMS: Platform[] = [
  { x: 0, y: 292, w: 640, h: 48 },
  { x: 150, y: 222, w: 120, h: 14 },
  { x: 315, y: 162, w: 130, h: 14 },
  { x: 470, y: 222, w: 110, h: 14 },
];

const SPIKES = [
  { x: 215, y: 276, w: 46, h: 16 },
  { x: 360, y: 276, w: 46, h: 16 },
];

const TOKEN = { x: 350, y: 120, w: 64, h: 24 };
const PORTAL = { x: 562, y: 238, w: 40, h: 54 };

export default function BugHunterMini({ muted, resetSignal }: BugHunterMiniProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef({ left: false, right: false, jump: false, shoot: false });
  const mutedRef = useRef(muted);
  const tapJumpTimerRef = useRef<number | null>(null);
  const shootActionRef = useRef<() => void>(() => {});
  const jumpActionRef = useRef<() => void>(() => {});

  const [hasBreak, setHasBreak] = useState(false);
  const [hearts, setHearts] = useState(3);
  const [dronePatched, setDronePatched] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [loops, setLoops] = useState(1);
  const [localReset, setLocalReset] = useState(0);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const player = {
      x: 46,
      y: 260,
      vx: 0,
      vy: 0,
      w: 22,
      h: 24,
      facing: 1,
      grounded: false,
      coyoteMs: 0,
      jumpBufMs: 0,
      invulnMs: 0,
    };
    const drone = { x: 350, y: 138, w: 24, h: 20, vx: 1.4, minX: 318, maxX: 420, alive: true };
    const shots: Array<{ x: number; y: number; vx: number }> = [];
    let currentHearts = 3;
    let tokenTaken = false;
    let levelDone = false;
    let loopCount = 1;
    let lastShotAt = 0;

    keysRef.current = { left: false, right: false, jump: false, shoot: false };
    setHasBreak(false);
    setHearts(3);
    setDronePatched(false);
    setCleared(false);
    setLoops(1);

    const triggerJump = () => {
      keysRef.current.jump = true;
      player.jumpBufMs = 120;
    };
    jumpActionRef.current = triggerJump;

    const firePatch = () => {
      if (levelDone) return;
      const now = performance.now();
      if (now - lastShotAt < 220) return;
      lastShotAt = now;
      shots.push({
        x: player.x + (player.facing > 0 ? player.w : -6),
        y: player.y + player.h * 0.45,
        vx: player.facing * 7.5,
      });
      playTone(620, 0.06, 'square', 0.035, mutedRef.current);
    };
    shootActionRef.current = firePatch;

    const damagePlayer = () => {
      if (player.invulnMs > 0 || levelDone) return;
      currentHearts -= 1;
      playTone(145, 0.16, 'sawtooth', 0.05, mutedRef.current);
      if (currentHearts <= 0) {
        currentHearts = 3;
        setHearts(3);
        player.x = 46;
        player.y = 260;
        player.vx = 0;
        player.vy = 0;
        player.invulnMs = 900;
        drone.alive = true;
        setDronePatched(false);
      } else {
        setHearts(currentHearts);
        player.vx = -player.facing * 3;
        player.vy = -6;
        player.invulnMs = 1050;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        if (!e.repeat) player.jumpBufMs = 120;
        keysRef.current.jump = true;
      }
      if (e.code === 'KeyX' || e.code === 'KeyF') {
        firePatch();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        keysRef.current.jump = false;
      }
    };
    const clearKeys = () => {
      keysRef.current = { left: false, right: false, jump: false, shoot: false };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;

    const draw = (now: number) => {
      const frameMs = Math.min(50, Math.max(1, now - lastNow));
      const dt = clampDtScale(frameMs);
      lastNow = now;
      elapsed += dt;

      if (!levelDone) {
        if (player.invulnMs > 0) player.invulnMs = Math.max(0, player.invulnMs - frameMs);
        if (player.jumpBufMs > 0) player.jumpBufMs = Math.max(0, player.jumpBufMs - frameMs);

        const accel = 2.6;
        if (keysRef.current.left) {
          player.vx = -accel;
          player.facing = -1;
        } else if (keysRef.current.right) {
          player.vx = accel;
          player.facing = 1;
        } else {
          player.vx *= Math.pow(0.72, dt);
        }

        if ((player.jumpBufMs > 0 || keysRef.current.jump) && (player.grounded || player.coyoteMs > 0)) {
          player.vy = -10.8;
          player.grounded = false;
          player.coyoteMs = 0;
          player.jumpBufMs = 0;
          playTone(360, 0.08, 'square', 0.035, mutedRef.current);
        }

        const prevVy = player.vy;
        player.vy = Math.min(12, player.vy + 0.56 * dt);
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // Horizontal bounds (infinite loop wrap before collecting break;)
        if (player.x < 10) player.x = 10;
        if (player.x + player.w > LOGICAL_W - 10) {
          if (!tokenTaken) {
            player.x = 46;
            loopCount += 1;
            setLoops(loopCount);
            playTone(190, 0.12, 'sawtooth', 0.04, mutedRef.current);
          } else {
            player.x = LOGICAL_W - 10 - player.w;
          }
        }

        // Platform collisions
        player.grounded = false;
        for (const p of PLATFORMS) {
          if (
            player.x + player.w > p.x &&
            player.x < p.x + p.w &&
            player.y + player.h >= p.y &&
            player.y + player.h - player.vy * dt <= p.y + 10 &&
            prevVy >= -0.2
          ) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
          }
        }
        if (player.grounded) {
          player.coyoteMs = 100;
        } else {
          player.coyoteMs = Math.max(0, player.coyoteMs - frameMs);
        }

        // Glitch drone patrol & collision
        if (drone.alive) {
          drone.x += drone.vx * dt;
          if (drone.x <= drone.minX || drone.x + drone.w >= drone.maxX) {
            drone.vx *= -1;
          }
          if (
            player.x + player.w > drone.x + 2 &&
            player.x < drone.x + drone.w - 2 &&
            player.y + player.h > drone.y + 2 &&
            player.y < drone.y + drone.h - 2
          ) {
            damagePlayer();
          }
        }

        // Patch shots
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i];
          s.x += s.vx * dt;
          if (s.x < 0 || s.x > LOGICAL_W) {
            shots.splice(i, 1);
            continue;
          }
          if (
            drone.alive &&
            s.x + 8 > drone.x &&
            s.x < drone.x + drone.w &&
            s.y + 8 > drone.y &&
            s.y < drone.y + drone.h
          ) {
            drone.alive = false;
            setDronePatched(true);
            shots.splice(i, 1);
            playSuccessChime(mutedRef.current);
          }
        }

        // Spike hit
        for (const s of SPIKES) {
          if (
            player.x + player.w > s.x + 4 &&
            player.x < s.x + s.w - 4 &&
            player.y + player.h > s.y + 3 &&
            player.y < s.y + s.h
          ) {
            damagePlayer();
          }
        }

        // Token pickup
        if (
          !tokenTaken &&
          player.x + player.w > TOKEN.x &&
          player.x < TOKEN.x + TOKEN.w &&
          player.y + player.h > TOKEN.y &&
          player.y < TOKEN.y + TOKEN.h
        ) {
          tokenTaken = true;
          setHasBreak(true);
          playSuccessChime(mutedRef.current);
        }

        // Portal check
        if (
          tokenTaken &&
          player.x + player.w > PORTAL.x &&
          player.x < PORTAL.x + PORTAL.w &&
          player.y + player.h > PORTAL.y
        ) {
          levelDone = true;
          setCleared(true);
          playSuccessChime(mutedRef.current);
        }
      }

      // Render
      ctx.fillStyle = '#070b14';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Circuit grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= LOGICAL_W; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_H);
        ctx.stroke();
      }
      for (let y = 0; y <= LOGICAL_H; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_W, y);
        ctx.stroke();
      }

      // Hint strip
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(16, 12, LOGICAL_W - 32, 26);
      ctx.strokeStyle = tokenTaken ? '#32c766' : '#38bdf8';
      ctx.strokeRect(16, 12, LOGICAL_W - 32, 26);
      ctx.fillStyle = tokenTaken ? '#86efac' : '#7dd3fc';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        tokenTaken
          ? 'while (true) patched! Reach the green EXIT PORTAL →'
          : 'Mini Stage: INFINITE_LOOP — jump up, grab break; to unlock exit!',
        LOGICAL_W / 2,
        25
      );

      // Platforms
      for (const p of PLATFORMS) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = p.y === 292 ? '#38bdf8' : '#32c766';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }

      // Spikes
      ctx.fillStyle = '#ef4444';
      for (const s of SPIKES) {
        const count = 3;
        const sw = s.w / count;
        for (let i = 0; i < count; i++) {
          const sx = s.x + i * sw;
          ctx.beginPath();
          ctx.moveTo(sx, s.y + s.h);
          ctx.lineTo(sx + sw / 2, s.y);
          ctx.lineTo(sx + sw, s.y + s.h);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Exit portal
      ctx.fillStyle = tokenTaken ? 'rgba(50, 199, 102, 0.22)' : 'rgba(148, 163, 184, 0.1)';
      ctx.strokeStyle = tokenTaken ? '#32c766' : '#64748b';
      ctx.lineWidth = 2;
      ctx.fillRect(PORTAL.x, PORTAL.y, PORTAL.w, PORTAL.h);
      ctx.strokeRect(PORTAL.x, PORTAL.y, PORTAL.w, PORTAL.h);
      ctx.fillStyle = tokenTaken ? '#86efac' : '#94a3b8';
      ctx.font = 'bold 9px "IBM Plex Mono", monospace';
      ctx.fillText(tokenTaken ? 'EXIT' : 'LOCK', PORTAL.x + PORTAL.w / 2, PORTAL.y + PORTAL.h / 2);

      // Floating break; keyword
      if (!tokenTaken) {
        const bob = Math.sin(elapsed * 0.08) * 4;
        ctx.save();
        ctx.shadowColor = '#34d399';
        ctx.shadowBlur = 12;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        roundedRectPath(ctx, TOKEN.x, TOKEN.y + bob, TOKEN.w, TOKEN.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ecfdf5';
        ctx.font = 'bold 12px "IBM Plex Mono", monospace';
        ctx.fillText('break;', TOKEN.x + TOKEN.w / 2, TOKEN.y + TOKEN.h / 2 + bob);
        ctx.restore();
      }

      // Patrolling Glitch Drone
      if (drone.alive) {
        ctx.save();
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.5;
        roundedRectPath(ctx, drone.x, drone.y, drone.w, drone.h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 9px "IBM Plex Mono", monospace';
        ctx.fillText('BUG', drone.x + drone.w / 2, drone.y + drone.h / 2);
        ctx.restore();
      }

      // Patch Shots
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 14px "IBM Plex Mono", monospace';
      for (const s of shots) {
        ctx.fillText(';', s.x, s.y);
      }

      // Byte AI Player
      ctx.save();
      if (player.invulnMs > 0 && Math.floor(player.invulnMs / 90) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#22d3ee';
      roundedRectPath(ctx, player.x, player.y, player.w, player.h, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#070b14';
      const eyeOffset = player.facing < 0 ? 4 : 8;
      ctx.fillRect(player.x + eyeOffset, player.y + 6, 3.5, 4);
      ctx.fillRect(player.x + eyeOffset + 7, player.y + 6, 3.5, 4);
      ctx.restore();

      if (levelDone) {
        ctx.fillStyle = 'rgba(7, 11, 20, 0.8)';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 24px "Space Grotesk", sans-serif';
        ctx.fillText('Bug Patched!', LOGICAL_W / 2, LOGICAL_H / 2 - 14);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '13px "IBM Plex Mono", monospace';
        ctx.fillText('Switch to Full Game for all levels & BSOD Boss.', LOGICAL_W / 2, LOGICAL_H / 2 + 16);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      if (tapJumpTimerRef.current) window.clearTimeout(tapJumpTimerRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [resetSignal, localReset]);

  const setKey = (key: 'left' | 'right' | 'jump', value: boolean) => {
    keysRef.current[key] = value;
  };

  const triggerCanvasTapJump = () => {
    jumpActionRef.current();
    if (tapJumpTimerRef.current) window.clearTimeout(tapJumpTimerRef.current);
    tapJumpTimerRef.current = window.setTimeout(() => {
      keysRef.current.jump = false;
    }, 120);
  };

  return (
    <div data-testid="bughunter-stage" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
        <span>
          HP <strong className="text-[#E11D48] dark:text-[#FB7185]">{'♥'.repeat(hearts)}</strong>
          {' '}· Loops <strong className="text-[#0F1714] dark:text-white tabular-nums">{loops}</strong>
        </span>
        <span>
          <strong className={hasBreak ? 'text-[#059669] dark:text-[#32C766]' : 'text-[#F59E0B]'}>
            {hasBreak ? 'break; acquired' : 'need break;'}
          </strong>
          {dronePatched ? ' · Bug Zapped' : ''}
        </span>
        <span>{cleared ? 'Stage Cleared' : 'Arrows / WASD · Space Jump · X Patch'}</span>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#0F1714]/15 dark:border-[#32C766]/25 bg-[#070b14]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onPointerDown={triggerCanvasTapJump}
          className="w-full h-auto block touch-none"
        />
      </div>

      {/* Mobile / Coarse Pointer Touch Pad */}
      <div className="flex md:hidden [@media(pointer:coarse)]:flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setKey('left', true);
            }}
            onPointerUp={() => setKey('left', false)}
            onPointerCancel={() => setKey('left', false)}
            onPointerLeave={() => setKey('left', false)}
            className="px-5 py-3 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
          >
            ←
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setKey('right', true);
            }}
            onPointerUp={() => setKey('right', false)}
            onPointerCancel={() => setKey('right', false)}
            onPointerLeave={() => setKey('right', false)}
            className="px-5 py-3 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
          >
            →
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              shootActionRef.current();
            }}
            className="px-4 py-3 rounded-lg bg-[#0C1610] border border-[#38BDF8]/50 text-[#38BDF8] font-mono text-sm font-bold active:bg-[#38BDF8]/20 touch-none select-none touch-manipulation"
          >
            PATCH
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              jumpActionRef.current();
            }}
            onPointerUp={() => setKey('jump', false)}
            onPointerCancel={() => setKey('jump', false)}
            onPointerLeave={() => setKey('jump', false)}
            className="px-5 py-3 rounded-lg bg-[#32C766] text-[#060B08] font-mono text-sm font-bold active:bg-[#4ADE80] touch-none select-none touch-manipulation"
          >
            JUMP
          </button>
        </div>
      </div>

      {cleared && (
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
