import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';

type Dir = 'R' | 'L' | 'U' | 'D';
type MirrorSlash = '/' | '\\';

interface CellPos {
  c: number;
  r: number;
}

interface MirrorSpec extends CellPos {
  initial: MirrorSlash;
}

interface LevelDef {
  id: number;
  name: string;
  par: number;
  cols: number;
  rows: number;
  emitter: { c: number; r: number; dir: Dir };
  target: CellPos;
  blockers: CellPos[];
  mirrors: MirrorSpec[];
}

const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'First Reflection',
    par: 2,
    cols: 6,
    rows: 4,
    emitter: { c: 0, r: 1, dir: 'R' },
    target: { c: 4, r: 3 },
    blockers: [
      { c: 4, r: 1 },
      { c: 2, r: 2 },
    ],
    mirrors: [
      { c: 3, r: 1, initial: '/' },
      { c: 3, r: 3, initial: '/' },
    ],
  },
  {
    id: 2,
    name: 'Zigzag Cavity',
    par: 3,
    cols: 6,
    rows: 4,
    emitter: { c: 0, r: 0, dir: 'R' },
    target: { c: 5, r: 1 },
    blockers: [
      { c: 3, r: 0 },
      { c: 1, r: 2 },
      { c: 3, r: 2 },
    ],
    mirrors: [
      { c: 2, r: 0, initial: '/' },
      { c: 2, r: 3, initial: '/' },
      { c: 4, r: 3, initial: '\\' },
      { c: 4, r: 1, initial: '\\' },
    ],
  },
  {
    id: 3,
    name: 'Prism Bridge',
    par: 4,
    cols: 6,
    rows: 4,
    emitter: { c: 0, r: 3, dir: 'R' },
    target: { c: 5, r: 3 },
    blockers: [
      { c: 2, r: 3 },
      { c: 3, r: 3 },
      { c: 3, r: 1 },
    ],
    mirrors: [
      { c: 1, r: 3, initial: '\\' },
      { c: 1, r: 0, initial: '\\' },
      { c: 4, r: 0, initial: '/' },
      { c: 4, r: 2, initial: '/' },
      { c: 5, r: 2, initial: '/' },
    ],
  },
];

const DIR_DELTA: Record<Dir, { dc: number; dr: number }> = {
  R: { dc: 1, dr: 0 },
  L: { dc: -1, dr: 0 },
  U: { dc: 0, dr: -1 },
  D: { dc: 0, dr: 1 },
};

function reflect(dir: Dir, slash: MirrorSlash): Dir {
  if (slash === '/') {
    if (dir === 'R') return 'U';
    if (dir === 'U') return 'R';
    if (dir === 'L') return 'D';
    return 'L';
  }
  if (dir === 'R') return 'D';
  if (dir === 'D') return 'R';
  if (dir === 'L') return 'U';
  return 'L';
}

const STORAGE_KEY = 'profet-prism-solved-v1';

interface PrismLightMiniProps {
  muted: boolean;
  resetSignal: number;
}

export default function PrismLightMini({ muted, resetSignal }: PrismLightMiniProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [moves, setMoves] = useState(0);
  const [solvedIds, setSolvedIds] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const level = LEVELS[levelIdx];
  const [mirrorStates, setMirrorStates] = useState<Record<string, MirrorSlash>>(() => {
    const map: Record<string, MirrorSlash> = {};
    for (const m of LEVELS[0].mirrors) map[`${m.c},${m.r}`] = m.initial;
    return map;
  });
  const [history, setHistory] = useState<Array<Record<string, MirrorSlash>>>([]);
  const mutedRef = useRef(muted);
  const celebratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const loadLevel = (idx: number) => {
    const next = LEVELS[idx];
    const map: Record<string, MirrorSlash> = {};
    for (const m of next.mirrors) map[`${m.c},${m.r}`] = m.initial;
    celebratedKeyRef.current = null;
    setLevelIdx(idx);
    setMirrorStates(map);
    setHistory([]);
    setMoves(0);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      loadLevel(levelIdx);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  // Ray-trace current emerald laser beam path
  const trace = useMemo(() => {
    const blockerSet = new Set(level.blockers.map((b) => `${b.c},${b.r}`));
    const points: Array<{ x: number; y: number }> = [];
    const cellSize = 100;
    const center = (c: number, r: number) => ({
      x: c * cellSize + cellSize / 2,
      y: r * cellSize + cellSize / 2,
    });

    let c = level.emitter.c;
    let r = level.emitter.r;
    let dir: Dir = level.emitter.dir;
    let hitTarget = false;

    // Start from left edge of emitter cell center
    points.push({ x: c * cellSize + 18, y: r * cellSize + cellSize / 2 });
    const visited = new Set<string>();

    for (let step = 0; step < 64; step++) {
      const stateKey = `${c},${r},${dir}`;
      if (visited.has(stateKey)) break;
      visited.add(stateKey);

      const { dc, dr } = DIR_DELTA[dir];
      const nc = c + dc;
      const nr = r + dr;

      if (nc < 0 || nc >= level.cols || nr < 0 || nr >= level.rows) {
        points.push({
          x: c * cellSize + cellSize / 2 + dc * (cellSize / 2),
          y: r * cellSize + cellSize / 2 + dr * (cellSize / 2),
        });
        break;
      }

      const nextKey = `${nc},${nr}`;
      if (blockerSet.has(nextKey)) {
        points.push({
          x: nc * cellSize + cellSize / 2 - dc * (cellSize * 0.34),
          y: nr * cellSize + cellSize / 2 - dr * (cellSize * 0.34),
        });
        break;
      }

      points.push(center(nc, nr));

      if (nc === level.target.c && nr === level.target.r) {
        hitTarget = true;
        break;
      }

      const slash = mirrorStates[nextKey];
      if (slash) {
        dir = reflect(dir, slash);
      }

      c = nc;
      r = nr;
    }

    return {
      hitTarget,
      polyline: points.map((p) => `${p.x},${p.y}`).join(' '),
    };
  }, [level, mirrorStates]);

  const handleRotateMirror = (c: number, r: number) => {
    const key = `${c},${r}`;
    if (!(key in mirrorStates)) return;
    playTone(460, 0.06, 'sine', 0.05, muted);
    setHistory((h) => [...h, mirrorStates]);
    setMoves((m) => m + 1);
    setMirrorStates((prev) => ({
      ...prev,
      [key]: prev[key] === '/' ? ('\\' as MirrorSlash) : ('/' as MirrorSlash),
    }));
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setMirrorStates(previous);
    setMoves((m) => Math.max(0, m - 1));
    playTone(340, 0.05, 'sine', 0.04, muted);
  };

  useEffect(() => {
    if (!trace.hitTarget) return;
    const key = `${level.id}-hit`;
    if (celebratedKeyRef.current !== key) {
      celebratedKeyRef.current = key;
      playSuccessChime(mutedRef.current);
    }
    setSolvedIds((prev) => {
      if (prev.includes(level.id)) return prev;
      const updated = [...prev, level.id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });
  }, [trace.hitTarget, level.id]);

  const viewW = level.cols * 100;
  const viewH = level.rows * 100;

  return (
    <div className="space-y-4">
      {/* Top level selector + HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E3EBE6] dark:bg-[#112018]">
          {LEVELS.map((lv, idx) => {
            const active = idx === levelIdx;
            const solved = solvedIds.includes(lv.id);
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => loadLevel(idx)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors touch-manipulation ${
                  active
                    ? 'bg-white dark:bg-[#060B08] text-[#059669] dark:text-[#32C766] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F1714] dark:hover:text-white'
                }`}
              >
                Lv {lv.id} {solved ? '· ✓' : ''}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
          <span>
            Moves <strong className="text-[#0F1714] dark:text-white">{moves}</strong>
            <span className="opacity-70"> / Par {level.par}</span>
          </span>
          <span className={trace.hitTarget ? 'text-[#059669] dark:text-[#32C766] font-semibold' : ''}>
            {trace.hitTarget
              ? moves <= level.par
                ? '★ Par Met'
                : 'Lit · Solved'
              : 'Tap mirrors to rotate'}
          </span>
        </div>
      </div>

      {/* Interactive Optical Board */}
      <div className="relative rounded-xl overflow-hidden bg-[#040906] border border-[#0F1714]/15 dark:border-[#32C766]/25 p-2 sm:p-4">
        <svg
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="w-full h-auto block select-none"
          role="application"
          aria-label={`Prism Light level ${level.id}: ${level.name}`}
        >
          {/* Optical breadboard dots & subtle grid */}
          {Array.from({ length: level.rows }, (_, r) =>
            Array.from({ length: level.cols }, (_, c) => (
              <g key={`${c}-${r}`}>
                <rect
                  x={c * 100 + 2}
                  y={r * 100 + 2}
                  width={96}
                  height={96}
                  rx={10}
                  fill="rgba(255,255,255,0.025)"
                  stroke="rgba(50,199,102,0.12)"
                  strokeWidth={1}
                />
                <circle cx={c * 100 + 50} cy={r * 100 + 50} r={2} fill="rgba(148,163,184,0.22)" />
              </g>
            ))
          )}

          {/* Laser beam glow + crisp core */}
          <polyline
            points={trace.polyline}
            fill="none"
            stroke={trace.hitTarget ? 'rgba(74,222,128,0.42)' : 'rgba(50,199,102,0.28)'}
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={trace.polyline}
            fill="none"
            stroke={trace.hitTarget ? '#86EFAC' : '#32C766'}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Blockers */}
          {level.blockers.map((b) => (
            <g key={`blk-${b.c}-${b.r}`}>
              <rect
                x={b.c * 100 + 18}
                y={b.r * 100 + 18}
                width={64}
                height={64}
                rx={10}
                fill="#13211B"
                stroke="#334155"
                strokeWidth={2}
              />
              <line
                x1={b.c * 100 + 30}
                y1={b.r * 100 + 30}
                x2={b.c * 100 + 70}
                y2={b.r * 100 + 70}
                stroke="#475569"
                strokeWidth={2}
              />
              <line
                x1={b.c * 100 + 70}
                y1={b.r * 100 + 30}
                x2={b.c * 100 + 30}
                y2={b.r * 100 + 70}
                stroke="#475569"
                strokeWidth={2}
              />
            </g>
          ))}

          {/* Laser Emitter */}
          <g>
            <rect
              x={level.emitter.c * 100 + 8}
              y={level.emitter.r * 100 + 28}
              width={44}
              height={44}
              rx={8}
              fill="#0E1E16"
              stroke="#32C766"
              strokeWidth={2.5}
            />
            <circle
              cx={level.emitter.c * 100 + 48}
              cy={level.emitter.r * 100 + 50}
              r={7}
              fill="#4ADE80"
            />
          </g>

          {/* Crystal Target */}
          <g>
            <polygon
              points={`${level.target.c * 100 + 50},${level.target.r * 100 + 18} ${level.target.c * 100 + 80},${level.target.r * 100 + 50} ${level.target.c * 100 + 50},${level.target.r * 100 + 82} ${level.target.c * 100 + 20},${level.target.r * 100 + 50}`}
              fill={trace.hitTarget ? 'rgba(50,199,102,0.5)' : 'rgba(74,150,255,0.18)'}
              stroke={trace.hitTarget ? '#86EFAC' : '#60A5FA'}
              strokeWidth={3}
            />
            <circle
              cx={level.target.c * 100 + 50}
              cy={level.target.r * 100 + 50}
              r={trace.hitTarget ? 10 : 7}
              fill={trace.hitTarget ? '#FFFFFF' : '#60A5FA'}
            />
          </g>

          {/* Clickable Mirrors */}
          {level.mirrors.map((m) => {
            const key = `${m.c},${m.r}`;
            const slash = mirrorStates[key] || m.initial;
            const cx = m.c * 100 + 50;
            const cy = m.r * 100 + 50;
            const x1 = slash === '/' ? cx - 28 : cx - 28;
            const y1 = slash === '/' ? cy + 28 : cy - 28;
            const x2 = slash === '/' ? cx + 28 : cx + 28;
            const y2 = slash === '/' ? cy - 28 : cy + 28;

            return (
              <g
                key={key}
                onClick={() => handleRotateMirror(m.c, m.r)}
                className="cursor-pointer touch-manipulation"
                role="button"
                tabIndex={0}
                aria-label={`Mirror at column ${m.c + 1}, row ${m.r + 1}, angled ${slash === '/' ? 'forward slash' : 'backslash'}. Click to rotate.`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRotateMirror(m.c, m.r);
                  }
                }}
              >
                <rect
                  x={m.c * 100 + 10}
                  y={m.r * 100 + 10}
                  width={80}
                  height={80}
                  rx={12}
                  fill="rgba(74,150,255,0.08)"
                  stroke="rgba(147,197,253,0.4)"
                  strokeWidth={1.5}
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#E2E8F0"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#60A5FA"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer guidance & Next Level */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          {trace.hitTarget ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#32C766]" aria-hidden="true" />
              <span className="font-medium text-[#059669] dark:text-[#32C766]">
                Level {level.id} complete in {moves} {moves === 1 ? 'rotation' : 'rotations'}.
              </span>
            </>
          ) : (
            <span>
              <strong className="text-[#0F1714] dark:text-white">{level.name}:</strong> Route the
              emerald laser from the left emitter into the diamond target.
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed touch-manipulation"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={() => loadLevel(levelIdx)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] cursor-pointer touch-manipulation"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          {trace.hitTarget && (
            <button
              type="button"
              onClick={() => loadLevel((levelIdx + 1) % LEVELS.length)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#059669] dark:bg-[#32C766] text-white dark:text-[#060B08] cursor-pointer touch-manipulation"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{levelIdx < LEVELS.length - 1 ? 'Next Level' : 'Replay Level 1'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
