import { useEffect, useRef, useState } from 'react';
import {
  Atom,
  Cpu,
  Dna,
  Eye,
  FlaskConical,
  Microscope,
  RotateCcw,
  Terminal,
  Trophy,
  Waves,
  Wind,
} from 'lucide-react';
import { playSuccessChime, playTone } from '../../utils/gameAudio';
import { calcMemoryMatchScore } from '../../utils/gameHelpers';

type GridMode = '4x3' | '4x4';

interface DeckSymbol {
  id: string;
  label: string;
  Icon: typeof Microscope;
}

const SYMBOLS: DeckSymbol[] = [
  { id: 'scope', label: 'Microscope', Icon: Microscope },
  { id: 'dna', label: 'DNA Helix', Icon: Dna },
  { id: 'cpu', label: 'Processor', Icon: Cpu },
  { id: 'flask', label: 'Lab Flask', Icon: FlaskConical },
  { id: 'wave', label: 'Signal Wave', Icon: Waves },
  { id: 'term', label: 'Terminal', Icon: Terminal },
  { id: 'atom', label: 'Optics Core', Icon: Atom },
  { id: 'wind', label: 'Airflow', Icon: Wind },
];

interface CardItem {
  uid: string;
  pairId: string;
  label: string;
  Icon: typeof Microscope;
  matched: boolean;
}

function buildDeck(mode: GridMode): CardItem[] {
  const pairCount = mode === '4x3' ? 6 : 8;
  const chosen = SYMBOLS.slice(0, pairCount);
  const deck: CardItem[] = [];
  chosen.forEach((sym) => {
    deck.push({ uid: `${sym.id}-a`, pairId: sym.id, label: sym.label, Icon: sym.Icon, matched: false });
    deck.push({ uid: `${sym.id}-b`, pairId: sym.id, label: sym.label, Icon: sym.Icon, matched: false });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function loadBestMoves(mode: GridMode): number | null {
  try {
    const raw = localStorage.getItem(`profet-memory-best-${mode}`);
    const val = raw ? Number(raw) : NaN;
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

interface MemoryMatchMiniProps {
  muted: boolean;
  resetSignal: number;
}

export default function MemoryMatchMini({ muted, resetSignal }: MemoryMatchMiniProps) {
  const [mode, setMode] = useState<GridMode>('4x3');
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck('4x3'));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [peekUsed, setPeekUsed] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [victory, setVictory] = useState(false);
  const [bestMoves, setBestMoves] = useState<number | null>(() => loadBestMoves('4x3'));

  const flipTimerRef = useRef<number | null>(null);
  const peekTimerRef = useRef<number | null>(null);

  const startNewGame = (nextMode: GridMode) => {
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    setMode(nextMode);
    setCards(buildDeck(nextMode));
    setFlipped([]);
    setLocked(false);
    setMoves(0);
    setScore(0);
    setStreak(0);
    setPeekUsed(false);
    setPeeking(false);
    setSeconds(0);
    setStarted(false);
    setVictory(false);
    setBestMoves(loadBestMoves(nextMode));
  };

  useEffect(() => {
    if (resetSignal > 0) {
      startNewGame(mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    if (!started || victory) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, victory]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
      if (peekTimerRef.current) window.clearTimeout(peekTimerRef.current);
    };
  }, []);

  const triggerPeek = () => {
    if (peekUsed || locked || victory || peeking) return;
    setPeekUsed(true);
    setPeeking(true);
    setLocked(true);
    playTone(540, 0.08, 'sine', 0.04, muted);
    peekTimerRef.current = window.setTimeout(() => {
      setPeeking(false);
      setLocked(false);
    }, 1300);
  };

  const handleCardClick = (index: number) => {
    if (locked || victory || peeking) return;
    const target = cards[index];
    if (!target || target.matched || flipped.includes(index)) return;

    if (!started) setStarted(true);
    playTone(392 + index * 12, 0.06, 'sine', 0.045, muted);

    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length < 2) return;

    const [aIdx, bIdx] = nextFlipped;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setLocked(true);

    if (cards[aIdx].pairId === cards[bIdx].pairId) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((prev) => prev + calcMemoryMatchScore(nextStreak));
      playTone(587.33, 0.11, 'triangle', 0.06, muted);
      flipTimerRef.current = window.setTimeout(() => {
        setCards((prev) => {
          const updated = prev.map((c, idx) =>
            idx === aIdx || idx === bIdx ? { ...c, matched: true } : c
          );
          if (updated.every((c) => c.matched)) {
            setVictory(true);
            playSuccessChime(muted);
            setBestMoves((prevBest) => {
              if (prevBest === null || nextMoves < prevBest) {
                try {
                  localStorage.setItem(`profet-memory-best-${mode}`, String(nextMoves));
                } catch {
                  // ignore storage errors
                }
                return nextMoves;
              }
              return prevBest;
            });
          }
          return updated;
        });
        setFlipped([]);
        setLocked(false);
      }, 280);
    } else {
      setStreak(0);
      flipTimerRef.current = window.setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 650);
    }
  };

  const matchedCount = cards.filter((c) => c.matched).length / 2;
  const totalPairs = cards.length / 2;
  const formattedTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Mode switcher & HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E3EBE6] dark:bg-[#112018]">
          {(['4x3', '4x4'] as GridMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => startNewGame(m)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors touch-manipulation ${
                mode === m
                  ? 'bg-white dark:bg-[#060B08] text-[#059669] dark:text-[#32C766] shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F1714] dark:hover:text-white'
              }`}
            >
              {m === '4x3' ? '4×3 · 12 Cards' : '4×4 · 16 Cards'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
          <span>
            Score <strong className="text-[#059669] dark:text-[#32C766]">{score}</strong>
          </span>
          {streak >= 2 && (
            <span className="px-1.5 py-0.5 rounded bg-[#B45309]/15 dark:bg-[#FBBF24]/15 text-[#B45309] dark:text-[#FBBF24] font-semibold">
              {streak}x
            </span>
          )}
          <span>
            Pairs{' '}
            <strong className="text-[#059669] dark:text-[#32C766]">
              {matchedCount}/{totalPairs}
            </strong>
          </span>
          <span>
            Moves <strong className="text-[#0F1714] dark:text-white">{moves}</strong>
          </span>
          <span>
            Time <strong className="text-[#0F1714] dark:text-white">{formattedTime}</strong>
          </span>
          {bestMoves !== null && (
            <span>
              Best <strong className="text-[#2563EB] dark:text-[#60A5FA]">{bestMoves}m</strong>
            </span>
          )}
        </div>
      </div>

      {/* Card Table */}
      <div className="rounded-xl bg-[#0B1710] dark:bg-[#050C08] border border-[#0F1714]/15 dark:border-[#32C766]/25 p-3 sm:p-5">
        <div className="grid grid-cols-4 gap-2 sm:gap-3.5 max-w-[480px] mx-auto">
          {cards.map((card, idx) => {
            const isFaceUp = peeking || card.matched || flipped.includes(idx);
            const Icon = card.Icon;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardClick(idx)}
                disabled={card.matched}
                aria-label={isFaceUp ? card.label : `Hidden card ${idx + 1}`}
                className={`aspect-square min-h-[60px] rounded-xl border flex flex-col items-center justify-center gap-1 transition-all duration-200 cursor-pointer select-none touch-manipulation ${
                  card.matched
                    ? 'bg-[#32C766]/20 border-[#32C766] text-[#86EFAC] scale-[0.98] cursor-default'
                    : isFaceUp
                      ? 'bg-white border-[#32C766] text-[#059669] shadow-md -translate-y-0.5'
                      : 'bg-[#12261A] border-[#32C766]/28 text-[#32C766]/60 hover:border-[#32C766] hover:bg-[#163021]'
                }`}
              >
                {isFaceUp ? (
                  <>
                    <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={1.8} aria-hidden="true" />
                    <span className="text-xs font-mono hidden sm:inline truncate max-w-[90%]">
                      {card.label}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-sm font-semibold opacity-75">?</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer state & restart */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          {victory ? (
            <>
              <Trophy className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
              <span className="font-medium text-[#059669] dark:text-[#32C766]">
                {score} pts — {totalPairs} pairs matched in {moves} moves ({formattedTime}).
              </span>
            </>
          ) : (
            <span>Flip two cards to match pairs and build combo streaks.</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!victory && (
            <button
              type="button"
              onClick={triggerPeek}
              disabled={peekUsed || peeking}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors touch-manipulation"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{peekUsed ? 'Peek Used' : 'Peek (1)'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => startNewGame(mode)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors touch-manipulation ${
              victory
                ? 'bg-[#059669] dark:bg-[#32C766] text-white dark:text-[#060B08]'
                : 'border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{victory ? 'Play Again' : 'Shuffle'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
