import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';
import { clampDtScale, roundedRectPath } from '../../utils/gameHelpers';

interface GravityFlipMiniProps {
  muted: boolean;
  resetSignal: number;
}

const COLS = 16;
const ROWS = 10;
const TILE = 38;
const W = COLS * TILE;
const H = ROWS * TILE;

const MINI_LEVELS: string[][] = [
  [
    '################',
    '#P............K#',
    '#..............#',
    '#...####..##...#',
    '#..............#',
    '#.....UU..UU...#',
    '#..............#',
    '#..##..........#',
    '#...SSS....E...#',
    '################',
  ],
  [
    '################',
    '#P..UU......UU.#',
    '#..............#',
    '#####..##..##..#',
    '#..............#',
    '#...K..........#',
    '#..###..####...#',
    '#..............#',
    '#..SSS..SS..E..#',
    '################',
  ],
  [
    '################',
    '#P...UU....UU.K#',
    '#..............#',
    '###..######..###',
    '#..............#',
    '#...##....##...#',
    '#..SSSS..SSSS..#',
    '#..............#',
    '#..SSS...E..SS.#',
    '################',
  ],
];

export default function GravityFlipMini({ muted, resetSignal }: GravityFlipMiniProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [levelIdx, setLevelIdx] = useState(0);
  const [hasKey, setHasKey] = useState(false);
  const [wonAll, setWonAll] = useState(false);
  const [paused, setPaused] = useState(false);
  const [flips, setFlips] = useState(0);
  const [elapsedSec, setElapsedSec] = useState('0.0');
  const [localReset, setLocalReset] = useState(0);

  const mutedRef = useRef(muted);
  const keysRef = useRef({ left: false, right: false });
  const flipActionRef = useRef<() => void>(() => {});
  const togglePauseRef = useRef<() => void>(() => {});
  const pausedRef = useRef(false);
  const wonAllRef = useRef(false);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    wonAllRef.current = wonAll;
  }, [wonAll]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = MINI_LEVELS[levelIdx] || MINI_LEVELS[0];
    let spawnX = TILE * 1.5;
    let spawnY = TILE * 1.5;
    const keyItems: Array<{ x: number; y: number; collected: boolean }> = [];
    let exitPos = { x: TILE * 12, y: TILE * 8 };

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = map[r][c];
        if (ch === 'P') {
          spawnX = c * TILE + 7;
          spawnY = r * TILE + 7;
        } else if (ch === 'K') {
          keyItems.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, collected: false });
        } else if (ch === 'E') {
          exitPos = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
        }
      }
    }

    const player = { x: spawnX, y: spawnY, w: 22, h: 22, vx: 0, vy: 0, grav: 1, grounded: false, coyoteMs: 0 };
    const trail: Array<{ x: number; y: number }> = [];
    let flipCount = 0;
    let advancing = false;
    let lastFlipAt = 0;
    let levelMs = 0;

    keysRef.current = { left: false, right: false };
    pausedRef.current = false;
    setPaused(false);
    setHasKey(false);
    setFlips(0);
    setElapsedSec('0.0');

    const togglePause = () => {
      if (wonAllRef.current || advancing) return;
      pausedRef.current = !pausedRef.current;
      setPaused(pausedRef.current);
    };
    togglePauseRef.current = togglePause;

    const doFlip = () => {
      const now = performance.now();
      if (pausedRef.current || advancing || wonAllRef.current) return;
      if ((!player.grounded && player.coyoteMs <= 0) || now - lastFlipAt < 85) return;
      lastFlipAt = now;
      player.grav *= -1;
      player.vy = player.grav * 2.2;
      player.grounded = false;
      player.coyoteMs = 0;
      flipCount += 1;
      setFlips(flipCount);
      playTone(player.grav < 0 ? 460 : 280, 0.08, 'triangle', 0.05, mutedRef.current);
    };
    flipActionRef.current = doFlip;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyP') {
        togglePause();
        return;
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        doFlip();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };
    const clearKeys = () => {
      keysRef.current = { left: false, right: false };
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);

    const isSolid = (x: number, y: number) => {
      const c = Math.floor(x / TILE);
      const r = Math.floor(y / TILE);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
      return map[r][c] === '#';
    };

    const hitsTile = (char: string) => {
      const pts = [
        [player.x + 3, player.y + 3],
        [player.x + player.w - 3, player.y + 3],
        [player.x + 3, player.y + player.h - 3],
        [player.x + player.w - 3, player.y + player.h - 3],
      ];
      return pts.some(([px, py]) => {
        const c = Math.floor(px / TILE);
        const r = Math.floor(py / TILE);
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return false;
        return map[r][c] === char;
      });
    };

    const resetPlayer = () => {
      player.x = spawnX;
      player.y = spawnY;
      player.vx = 0;
      player.vy = 0;
      player.grav = 1;
      player.grounded = false;
      player.coyoteMs = 0;
      trail.length = 0;
      keyItems.forEach((k) => { k.collected = false; });
      setHasKey(false);
      playTone(150, 0.16, 'sawtooth', 0.045, mutedRef.current);
    };

    let rafId = 0;
    let lastNow = performance.now();
    let elapsed = 0;
    let nextTimer: number | null = null;
    let lastSecTick = 0;

    const loop = (now: number) => {
      const frameMs = Math.min(50, Math.max(1, now - lastNow));
      const dt = clampDtScale(frameMs);
      lastNow = now;
      elapsed += dt;

      const allKeysCollected = keyItems.length === 0 || keyItems.every((k) => k.collected);

      if (!pausedRef.current && !advancing && !wonAllRef.current) {
        levelMs += frameMs;
        if (now - lastSecTick > 100) {
          lastSecTick = now;
          setElapsedSec((levelMs / 1000).toFixed(1));
        }

        if (keysRef.current.left) player.vx = -3.1;
        else if (keysRef.current.right) player.vx = 3.1;
        else player.vx *= Math.pow(0.65, dt);

        // X movement
        const nx = player.x + player.vx * dt;
        if (
          !isSolid(nx, player.y + 2) &&
          !isSolid(nx + player.w, player.y + 2) &&
          !isSolid(nx, player.y + player.h - 2) &&
          !isSolid(nx + player.w, player.y + player.h - 2)
        ) {
          player.x = nx;
        }

        // Y movement with gravity direction & coyote time
        player.vy = Math.max(-9.5, Math.min(9.5, player.vy + player.grav * 0.62 * dt));
        const ny = player.y + player.vy * dt;
        player.grounded = false;
        if (player.vy > 0) {
          if (isSolid(player.x + 2, ny + player.h) || isSolid(player.x + player.w - 2, ny + player.h)) {
            player.y = Math.floor((ny + player.h) / TILE) * TILE - player.h;
            player.vy = 0;
            if (player.grav > 0) player.grounded = true;
          } else {
            player.y = ny;
          }
        } else {
          if (isSolid(player.x + 2, ny) || isSolid(player.x + player.w - 2, ny)) {
            player.y = (Math.floor(ny / TILE) + 1) * TILE;
            player.vy = 0;
            if (player.grav < 0) player.grounded = true;
          } else {
            player.y = ny;
          }
        }

        if (player.grounded) {
          player.coyoteMs = 95;
        } else {
          player.coyoteMs = Math.max(0, player.coyoteMs - frameMs);
        }

        trail.unshift({ x: player.x, y: player.y });
        if (trail.length > 7) trail.pop();

        // Spikes
        if (hitsTile('S') || hitsTile('U')) {
          resetPlayer();
        }

        // Key collection
        for (const k of keyItems) {
          if (!k.collected) {
            const dist = Math.hypot(player.x + player.w / 2 - k.x, player.y + player.h / 2 - k.y);
            if (dist < 22) {
              k.collected = true;
              const nowAll = keyItems.every((item) => item.collected);
              setHasKey(nowAll);
              playSuccessChime(mutedRef.current);
            }
          }
        }

        // Exit portal
        if (allKeysCollected) {
          const dist = Math.hypot(player.x + player.w / 2 - exitPos.x, player.y + player.h / 2 - exitPos.y);
          if (dist < 24) {
            advancing = true;
            playSuccessChime(mutedRef.current);
            if (levelIdx + 1 < MINI_LEVELS.length) {
              nextTimer = window.setTimeout(() => setLevelIdx((i) => i + 1), 360);
            } else {
              wonAllRef.current = true;
              setWonAll(true);
            }
          }
        }
      }

      // Draw
      ctx.fillStyle = '#090f18';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = map[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (ch === '#') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
          } else if (ch === 'S') {
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(x + 2, y + TILE);
            ctx.lineTo(x + TILE / 2, y + TILE - 16);
            ctx.lineTo(x + TILE - 2, y + TILE);
            ctx.closePath();
            ctx.fill();
          } else if (ch === 'U') {
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(x + 2, y);
            ctx.lineTo(x + TILE / 2, y + 16);
            ctx.lineTo(x + TILE - 2, y);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Keys
      for (const k of keyItems) {
        if (k.collected) continue;
        const bob = Math.sin(elapsed * 0.09) * 3.5;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(k.x - 4, k.y + bob, 6.5, 0, Math.PI * 2);
        ctx.moveTo(k.x + 2.5, k.y + bob);
        ctx.lineTo(k.x + 12, k.y + bob);
        ctx.moveTo(k.x + 9, k.y + bob);
        ctx.lineTo(k.x + 9, k.y + bob + 4);
        ctx.stroke();
      }

      // Exit portal
      ctx.save();
      ctx.translate(exitPos.x, exitPos.y);
      ctx.strokeStyle = allKeysCollected ? '#32c766' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 14, elapsed * 0.05, elapsed * 0.05 + Math.PI * 1.45);
      ctx.stroke();
      ctx.fillStyle = allKeysCollected ? 'rgba(50, 199, 102, 0.35)' : 'rgba(100, 116, 139, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Motion Trail
      trail.forEach((t, idx) => {
        ctx.fillStyle = `rgba(34, 211, 238, ${Math.max(0.05, 0.28 - idx * 0.04)})`;
        ctx.fillRect(t.x + 3, t.y + 3, player.w - 6, player.h - 6);
      });

      // Player cube
      ctx.save();
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#22d3ee';
      roundedRectPath(ctx, player.x, player.y, player.w, player.h, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#090f18';
      const ey = player.grav > 0 ? player.y + 6 : player.y + 12;
      ctx.fillRect(player.x + 5, ey, 4, 4);
      ctx.fillRect(player.x + 13, ey, 4, 4);
      ctx.restore();

      if (pausedRef.current && !wonAllRef.current) {
        ctx.fillStyle = 'rgba(9, 15, 24, 0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 24px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Paused', W / 2, H / 2 - 6);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.fillText('Tap Resume or press P', W / 2, H / 2 + 18);
      } else if (wonAllRef.current) {
        ctx.fillStyle = 'rgba(9, 15, 24, 0.84)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 26px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('All 3 Mini Levels Cleared!', W / 2, H / 2 - 12);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '13px "IBM Plex Mono", monospace';
        ctx.fillText('Open Full Game above for all 30 levels.', W / 2, H / 2 + 16);
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      if (nextTimer) window.clearTimeout(nextTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
    };
  }, [levelIdx, resetSignal, localReset]);

  useEffect(() => {
    wonAllRef.current = false;
    setWonAll(false);
    setLevelIdx(0);
  }, [resetSignal, localReset]);

  return (
    <div data-testid="gravity-flip-stage" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
        <span>
          Level <strong className="text-[#0F1714] dark:text-white">{levelIdx + 1} / {MINI_LEVELS.length}</strong>
        </span>
        <span>
          Time <strong className="text-[#0F1714] dark:text-white tabular-nums">{elapsedSec}s</strong>
        </span>
        <span>
          Flips <strong className="text-[#0F1714] dark:text-white tabular-nums">{flips}</strong>
        </span>
        <div className="flex items-center gap-2">
          <span className={hasKey ? 'text-[#059669] dark:text-[#32C766] font-semibold' : ''}>
            {hasKey ? 'Portal Open' : 'Grab Key'}
          </span>
          {!wonAll && (
            <button
              type="button"
              onClick={() => togglePauseRef.current()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] cursor-pointer touch-manipulation"
            >
              {paused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#0F1714]/15 dark:border-[#32C766]/25 bg-[#090f18]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerDown={() => flipActionRef.current()}
          className="w-full h-auto block cursor-pointer touch-none"
        />
      </div>

      <div className="flex md:hidden [@media(pointer:coarse)]:flex items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              keysRef.current.left = true;
            }}
            onPointerUp={() => {
              keysRef.current.left = false;
            }}
            onPointerCancel={() => {
              keysRef.current.left = false;
            }}
            onPointerLeave={() => {
              keysRef.current.left = false;
            }}
            className="px-5 py-3 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
          >
            ←
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              keysRef.current.right = true;
            }}
            onPointerUp={() => {
              keysRef.current.right = false;
            }}
            onPointerCancel={() => {
              keysRef.current.right = false;
            }}
            onPointerLeave={() => {
              keysRef.current.right = false;
            }}
            className="px-5 py-3 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
          >
            →
          </button>
        </div>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            flipActionRef.current();
          }}
          className="px-6 py-3 rounded-lg bg-[#32C766] text-[#060B08] font-mono text-sm font-bold active:bg-[#4ADE80] touch-none select-none touch-manipulation"
        >
          FLIP
        </button>
      </div>

      {wonAll && (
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
