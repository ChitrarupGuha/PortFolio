import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';
import {
  checkSnakeSelfCollision,
  enqueueSnakeDir,
  roundedRectPath,
  swipeToDirection,
  type GridDir,
} from '../../utils/gameHelpers';

interface SnakeMiniProps {
  muted: boolean;
  resetSignal: number;
}

type SnakeMode = 'classic' | 'wrap' | 'speed' | 'obstacles';

const GRID = 18;
const CELL = 22;
const SIZE = GRID * CELL;

const OBSTACLES: Array<[number, number]> = [
  [5, 5], [6, 5], [5, 6],
  [12, 5], [11, 5], [12, 6],
  [5, 12], [6, 12], [5, 11],
  [12, 12], [11, 12], [12, 11],
];

const MODE_LABELS: Record<SnakeMode, string> = {
  classic: 'Classic',
  wrap: 'Wrap',
  speed: 'Speed',
  obstacles: 'Walls',
};

function readBest(mode: SnakeMode): number {
  try {
    return parseInt(localStorage.getItem(`profet_snake_best_${mode}`) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

export default function SnakeMini({ muted, resetSignal }: SnakeMiniProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<SnakeMode>('classic');
  const [score, setScore] = useState(0);
  const [lengthCount, setLengthCount] = useState(3);
  const [best, setBest] = useState<number>(() => readBest('classic'));
  const [gameState, setGameState] = useState<'playing' | 'paused' | 'over'>('playing');
  const [localReset, setLocalReset] = useState(0);

  const currentDirRef = useRef<GridDir>({ dx: 1, dy: 0 });
  const dirQueueRef = useRef<GridDir[]>([]);
  const pausedRef = useRef(false);
  const waitingRef = useRef(true);
  const togglePauseRef = useRef<() => void>(() => {});
  const mutedRef = useRef(muted);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    setBest(readBest(mode));
  }, [mode]);

  const queueDir = (dx: number, dy: number) => {
    if (waitingRef.current) {
      waitingRef.current = false;
      if (dx === -1 && dy === 0) {
        // Prevent immediate reversal into the initial body facing right
        return;
      }
      currentDirRef.current = { dx, dy };
      return;
    }
    dirQueueRef.current = enqueueSnakeDir(dirQueueRef.current, currentDirRef.current, { dx, dy });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snake: Array<{ x: number; y: number }> = [
      { x: 6, y: 9 },
      { x: 5, y: 9 },
      { x: 4, y: 9 },
    ];
    currentDirRef.current = { dx: 1, dy: 0 };
    dirQueueRef.current = [];
    pausedRef.current = false;
    waitingRef.current = true;
    let currentScore = 0;
    let applesEaten = 0;
    let alive = true;
    let speedMs = mode === 'speed' ? 88 : 122;
    let timerId = 0;
    let bonusFood: { x: number; y: number; ticksLeft: number; maxTicks: number } | null = null;

    setScore(0);
    setLengthCount(snake.length);
    setGameState('playing');

    const isObstacle = (x: number, y: number) =>
      mode === 'obstacles' && OBSTACLES.some(([ox, oy]) => ox === x && oy === y);

    const findFreeCell = (exclude?: { x: number; y: number } | null): { x: number; y: number } | null => {
      const free: Array<{ x: number; y: number }> = [];
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          if (
            !snake.some((s) => s.x === x && s.y === y) &&
            !isObstacle(x, y) &&
            (!exclude || exclude.x !== x || exclude.y !== y)
          ) {
            free.push({ x, y });
          }
        }
      }
      if (free.length === 0) return null;
      return free[Math.floor(Math.random() * free.length)];
    };

    let food = findFreeCell(null) || { x: 1, y: 1 };

    const draw = () => {
      ctx.fillStyle = '#060c09';
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.strokeStyle = 'rgba(50, 199, 102, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(SIZE, i * CELL);
        ctx.stroke();
      }

      if (mode === 'obstacles') {
        ctx.fillStyle = '#334155';
        for (const [ox, oy] of OBSTACLES) {
          roundedRectPath(ctx, ox * CELL + 1.5, oy * CELL + 1.5, CELL - 3, CELL - 3, 4);
          ctx.fill();
        }
      }

      // Golden Bonus Fruit with decay ring
      if (bonusFood) {
        const bx = (bonusFood.x + 0.5) * CELL;
        const by = (bonusFood.y + 0.5) * CELL;
        const ratio = bonusFood.ticksLeft / bonusFood.maxTicks;
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, CELL * 0.44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(bx, by, CELL * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Food
      ctx.save();
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc((food.x + 0.5) * CELL, (food.y + 0.5) * CELL, CELL * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Snake
      snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#4ade80' : '#32c766';
        roundedRectPath(ctx, seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4, 4);
        ctx.fill();
      });

      if (!alive || pausedRef.current) {
        ctx.fillStyle = 'rgba(6, 12, 9, 0.78)';
        ctx.fillRect(0, 0, SIZE, SIZE);
        ctx.fillStyle = alive ? '#38bdf8' : '#f43f5e';
        ctx.font = 'bold 24px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(alive ? 'Paused' : 'Game Over', SIZE / 2, SIZE / 2 - 8);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.fillText(
          alive ? 'Tap Resume or press Space' : 'Press Enter or Play Again below',
          SIZE / 2,
          SIZE / 2 + 18
        );
      } else if (waitingRef.current) {
        ctx.fillStyle = 'rgba(6, 12, 9, 0.56)';
        ctx.fillRect(0, SIZE - 42, SIZE, 42);
        ctx.fillStyle = '#4ade80';
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Tap Arrow / D-Pad or Swipe to Start', SIZE / 2, SIZE - 16);
      }
    };

    togglePauseRef.current = () => {
      if (!alive) return;
      if (waitingRef.current) {
        waitingRef.current = false;
        draw();
        return;
      }
      pausedRef.current = !pausedRef.current;
      setGameState(pausedRef.current ? 'paused' : 'playing');
      draw();
    };

    const tick = () => {
      if (!alive) return;
      if (!pausedRef.current && !waitingRef.current) {
        if (dirQueueRef.current.length > 0) {
          currentDirRef.current = dirQueueRef.current.shift()!;
        }

        let nx = snake[0].x + currentDirRef.current.dx;
        let ny = snake[0].y + currentDirRef.current.dy;

        if (mode === 'wrap') {
          nx = (nx + GRID) % GRID;
          ny = (ny + GRID) % GRID;
        } else if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
          alive = false;
          setGameState('over');
          playTone(130, 0.2, 'sawtooth', 0.05, mutedRef.current);
          draw();
          return;
        }

        const ateFood = nx === food.x && ny === food.y;
        const ateBonus = Boolean(bonusFood && nx === bonusFood.x && ny === bonusFood.y);
        const willGrow = ateFood || ateBonus;

        if (isObstacle(nx, ny) || checkSnakeSelfCollision(snake, nx, ny, willGrow)) {
          alive = false;
          setGameState('over');
          playTone(130, 0.2, 'sawtooth', 0.05, mutedRef.current);
          draw();
          return;
        }

        snake.unshift({ x: nx, y: ny });
        if (willGrow) {
          if (ateFood) {
            currentScore += 10;
            applesEaten += 1;
            const nextFood = findFreeCell(bonusFood);
            if (nextFood) food = nextFood;
            if (!bonusFood && applesEaten % 4 === 0) {
              const bf = findFreeCell(food);
              if (bf) bonusFood = { x: bf.x, y: bf.y, ticksLeft: 32, maxTicks: 32 };
            }
            if (mode === 'speed' && speedMs > 58) speedMs -= 2;
          }
          if (ateBonus) {
            currentScore += 30;
            bonusFood = null;
          }
          setScore(currentScore);
          setLengthCount(snake.length);
          const stored = readBest(mode);
          if (currentScore > stored) {
            try {
              localStorage.setItem(`profet_snake_best_${mode}`, String(currentScore));
            } catch {
              // ignore storage errors
            }
            setBest(currentScore);
          }
          playSuccessChime(mutedRef.current);
        } else {
          snake.pop();
          if (bonusFood) {
            bonusFood.ticksLeft -= 1;
            if (bonusFood.ticksLeft <= 0) bonusFood = null;
          }
        }
      }
      draw();
      timerId = window.setTimeout(tick, speedMs);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!alive && e.code === 'Enter') {
        e.preventDefault();
        setLocalReset((n) => n + 1);
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Space') {
        togglePauseRef.current();
        return;
      }
      if (pausedRef.current) return;
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': queueDir(0, -1); break;
        case 'ArrowDown': case 's': case 'S': queueDir(0, 1); break;
        case 'ArrowLeft': case 'a': case 'A': queueDir(-1, 0); break;
        case 'ArrowRight': case 'd': case 'D': queueDir(1, 0); break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    draw();
    timerId = window.setTimeout(tick, speedMs);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, resetSignal, localReset]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    touchStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!touchStartRef.current) return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    const dir = swipeToDirection(dx, dy, 18);
    if (dir === 'U') queueDir(0, -1);
    else if (dir === 'D') queueDir(0, 1);
    else if (dir === 'L') queueDir(-1, 0);
    else if (dir === 'R') queueDir(1, 0);
  };

  return (
    <div data-testid="snake-mini-stage" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E3EBE6] dark:bg-[#112018]">
          {(['classic', 'wrap', 'speed', 'obstacles'] as SnakeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium cursor-pointer transition-colors touch-manipulation ${
                mode === m
                  ? 'bg-white dark:bg-[#060B08] text-[#059669] dark:text-[#32C766]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
          <span>
            Len <strong className="text-[#0F1714] dark:text-white">{lengthCount}</strong>
          </span>
          <span>
            Score <strong className="text-[#0F1714] dark:text-white">{score}</strong>
          </span>
          <span>
            Best <strong className="text-[#059669] dark:text-[#32C766]">{best}</strong>
          </span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[396px] overflow-hidden rounded-xl border border-[#0F1714]/15 dark:border-[#32C766]/25 bg-[#060c09]">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={() => { touchStartRef.current = null; }}
          className="w-full h-auto block touch-none"
        />
      </div>

      {/* Mobile / Coarse Pointer D-Pad */}
      <div className="mx-auto grid md:hidden [@media(pointer:coarse)]:grid grid-cols-3 gap-2 max-w-[210px]">
        <div />
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); queueDir(0, -1); }}
          className="py-2.5 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
        >
          ↑
        </button>
        <div />
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); queueDir(-1, 0); }}
          className="py-2.5 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
        >
          ←
        </button>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); queueDir(0, 1); }}
          className="py-2.5 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
        >
          ↓
        </button>
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); queueDir(1, 0); }}
          className="py-2.5 rounded-lg bg-[#0C1610] border border-[#32C766]/30 text-white font-mono text-sm active:bg-[#32C766]/25 touch-none select-none touch-manipulation"
        >
          →
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
        <span>Arrows / WASD or swipe to steer</span>
        <div className="flex items-center gap-2">
          {gameState !== 'over' && (
            <button
              type="button"
              onClick={() => togglePauseRef.current()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] cursor-pointer touch-manipulation"
            >
              {gameState === 'paused' ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => setLocalReset((n) => n + 1)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold cursor-pointer touch-manipulation ${
              gameState === 'over'
                ? 'bg-[#059669] dark:bg-[#32C766] text-white dark:text-[#060B08]'
                : 'border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{gameState === 'over' ? 'Play Again' : 'Restart'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
