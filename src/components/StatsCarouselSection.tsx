import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { CAROUSEL_STATS, type CarouselStatSlide } from '../data/portfolioData';

const STEP_DEG = 360 / CAROUSEL_STATS.length; // 45 deg for 8 cards

function normalizeIndex(angleDeg: number): number {
  const mod = ((-angleDeg) % 360 + 360) % 360;
  return Math.round(mod / STEP_DEG) % CAROUSEL_STATS.length;
}

function renderCardContent(slide: CarouselStatSlide) {
  switch (slide.id) {
    case 'skills-loading':
      return (
        <div className="space-y-1.5 mt-2">
          {['Python', 'JavaScript', 'MediaPipe', 'Clinical Lab'].map((item) => (
            <div
              key={item}
              className="flex items-center gap-2 text-[11px] font-mono-tabular text-[#0C0D10]/85 dark:text-white/85"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#32C766] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>
      );

    case 'academic':
      return (
        <div className="mt-2 space-y-1.5">
          <div className="text-2xl sm:text-3xl font-semibold text-[#0C0D10] dark:text-white leading-none font-mono-tabular">
            B+
          </div>
          <div className="h-0.5 w-full bg-gradient-to-r from-[#2563EB]/60 dark:from-[#32C766]/60 to-transparent rounded" />
          <div className="text-[11px] leading-snug text-[#52525B] dark:text-white/60">
            Madhyamik 2022
            <br />
            Higher Sec. 2024 · PCB
          </div>
        </div>
      );

    case 'project-growth':
      return (
        <div className="mt-2 space-y-1.5">
          <div className="text-2xl sm:text-3xl font-semibold text-[#2563EB] dark:text-[#32C766] leading-none font-mono-tabular">
            +10
          </div>
          <div className="text-[11px] leading-snug text-[#52525B] dark:text-white/60">
            Builds shipped since 2024
          </div>
        </div>
      );

    case 'nucleimapper':
      return (
        <div className="flex flex-col items-center justify-center mt-0.5">
          <div className="relative w-14 h-14 sm:w-16 sm:h-16">
            <svg className="w-full h-full" viewBox="0 0 90 90" aria-hidden="true">
              <circle
                cx="45"
                cy="45"
                r="32"
                fill="none"
                stroke="rgba(59,130,246,0.18)"
                strokeWidth="8"
              />
              <circle
                cx="45"
                cy="45"
                r="32"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray="201"
                strokeDashoffset="20.5"
                transform="rotate(-90 45 45)"
                className="text-[#2563EB] dark:text-[#32C766] carousel-ring-progress"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono-tabular text-[11px] font-bold text-[#2563EB] dark:text-[#32C766]">
              89.8%
            </div>
          </div>
          <div className="text-[11px] font-mono-tabular text-[#52525B] dark:text-white/75 mt-1">
            NucleiMapper
          </div>
        </div>
      );

    case 'lab-internship':
      return (
        <div className="mt-2 space-y-1.5">
          <div className="text-2xl sm:text-3xl font-semibold text-[#0C0D10] dark:text-white leading-none font-mono-tabular">
            6mo
          </div>
          <div className="h-0.5 w-full bg-gradient-to-r from-[#2563EB]/60 dark:from-[#32C766]/60 to-transparent rounded" />
          <div className="text-[11px] leading-snug text-[#52525B] dark:text-white/60">
            AccuHealth ×2
            <br />
            CBC · HbA1c · Smear · PT
          </div>
        </div>
      );

    case 'parallel-tracks':
      return (
        <div className="flex flex-col items-center justify-center mt-2">
          <div className="flex items-center gap-1 flex-wrap justify-center">
            {['BCA', 'DMLT', 'CERT'].map((lbl) => (
              <span
                key={lbl}
                className="px-1.5 py-1 rounded-md border border-[#2563EB]/45 dark:border-[#32C766]/55 bg-[#2563EB]/10 dark:bg-[#32C766]/10 text-[10px] font-mono-tabular font-bold text-[#0C0D10] dark:text-white leading-none"
              >
                {lbl}
              </span>
            ))}
          </div>
          <div className="text-[11px] text-[#52525B] dark:text-white/60 mt-2">
            3 tracks since 2024
          </div>
        </div>
      );

    case 'timeline':
      return (
        <div className="mt-2 space-y-1.5">
          <div className="flex items-end gap-1.5 h-10 sm:h-12">
            {[25, 45, 70, 86, 100].map((h, i) => (
              <div
                key={h}
                className={`flex-1 rounded-t-sm ${
                  i === 4
                    ? 'bg-[#2563EB] dark:bg-[#4ADE80]'
                    : 'bg-[#2563EB]/65 dark:bg-[#32C766]/70'
                }`}
                style={{
                  height: `${h}%`,
                  opacity: i < 2 ? 0.45 + i * 0.2 : 1,
                }}
              />
            ))}
          </div>
          <div className="text-[10px] font-mono-tabular text-[#52525B] dark:text-white/60">
            2022 → 2026 · Climbing
          </div>
        </div>
      );

    default:
      return (
        <div className="mt-2 space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            {[1, 0.8, 0.9, 0.65].map((op, idx) => (
              <div
                key={idx}
                className="h-2 rounded-sm bg-[#2563EB] dark:bg-[#32C766]"
                style={{ opacity: op }}
              />
            ))}
          </div>
          <div className="text-[11px] leading-snug text-[#52525B] dark:text-white/60">
            Python · JS · Docker
            <br />
            MediaPipe · Clinical Lab
          </div>
        </div>
      );
  }
}

export default function StatsCarouselSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const angleRef = useRef(0);
  const targetAngleRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startAngle: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startAngle: 0,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let isVisible = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (targetAngleRef.current !== null) {
        const diff = targetAngleRef.current - angleRef.current;
        angleRef.current += diff * Math.min(1, dt * 8);
        if (Math.abs(diff) < 0.15) {
          angleRef.current = targetAngleRef.current;
          targetAngleRef.current = null;
        }
      } else if (!pausedRef.current && !dragRef.current.active && !prefersReduced) {
        angleRef.current -= dt * 13;
      }

      if (ringRef.current) {
        ringRef.current.style.transform = `rotateY(${angleRef.current.toFixed(2)}deg)`;
      }

      const nextIdx = normalizeIndex(angleRef.current);
      setActiveIndex((prev) => (prev !== nextIdx ? nextIdx : prev));

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || !isVisible || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { rootMargin: '120px' }
    );

    if (sectionRef.current) {
      io.observe(sectionRef.current);
    }

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const handleJumpToSlide = (index: number) => {
    const desiredMod = -index * STEP_DEG;
    const currentCycles = Math.round((angleRef.current - desiredMod) / 360);
    targetAngleRef.current = desiredMod + currentCycles * 360;
  };

  const handleStep = (dir: -1 | 1) => {
    const nextIdx =
      (activeIndex + dir + CAROUSEL_STATS.length) % CAROUSEL_STATS.length;
    handleJumpToSlide(nextIdx);
  };

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startAngle: angleRef.current,
    };
    targetAngleRef.current = null;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (dragRef.current.pointerId !== null && e.pointerId !== dragRef.current.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    angleRef.current = dragRef.current.startAngle + dx * 0.42;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    if (dragRef.current.pointerId !== null && e.pointerId !== dragRef.current.pointerId) return;
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const activeSlide = CAROUSEL_STATS[activeIndex];

  return (
    <section
      id="journey"
      ref={sectionRef}
      aria-label="Revolving 3D milestone carousel"
      className="relative z-10 border-t border-black/8 dark:border-white/10 py-14 sm:py-20 px-4 sm:px-6 max-w-7xl mx-auto"
    >
      <div className="rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#0E0F14] p-5 sm:p-8 lg:p-10 overflow-hidden">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-black/8 dark:border-white/10">
          <div className="space-y-1.5">
            <p className="text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
              Milestone Orbit · 3D Carousel
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6]"
            >
              Journey in Motion
            </h2>
            <p className="text-sm text-[#52525B] dark:text-[#A1A1AA] max-w-[54ch]">
              BCA, DMLT, AccuHealth clinical internships, and AI engineering running in
              parallel. Drag to revolve or click any orbiting plate.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTogglePause}
              aria-pressed={isPaused}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/15 bg-[#F5F4F0] dark:bg-[#15171E] text-[#0C0D10] dark:text-[#F4F4F6] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Resume Spin</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                  <span>Pause Spin</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0C0D10] text-white dark:bg-[#F4F4F6] dark:text-[#060608] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Next Slide</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main 2-Col Stage: 3D Carousel Left, Synced Spotlight Panel Right */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div
            className="lg:col-span-7 stats-carousel-scene h-[220px] sm:h-[290px] flex items-center justify-center select-none touch-pan-y cursor-grab active:cursor-grabbing rounded-xl bg-[#ECEAE4]/70 dark:bg-[#080A0F] border border-black/8 dark:border-white/10 overflow-hidden relative"
            onMouseEnter={() => {
              pausedRef.current = true;
            }}
            onMouseLeave={() => {
              pausedRef.current = isPaused;
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            aria-label="Revolving 3D stats carousel"
          >
            <div ref={ringRef} className="stats-carousel-ring">
              {CAROUSEL_STATS.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => handleJumpToSlide(idx)}
                  className={`stats-carousel-face text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    activeIndex === idx
                      ? 'bg-white dark:bg-[#121622] border-[#2563EB] dark:border-[#32C766] shadow-lg'
                      : 'bg-white/95 dark:bg-[#0E1119]/95 border-black/12 dark:border-white/15 shadow-md'
                  }`}
                >
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#2563EB] dark:text-[#4ADE80] truncate">
                    {slide.tag}
                  </div>
                  {renderCardContent(slide)}
                </button>
              ))}
            </div>
            <div className="pointer-events-none absolute bottom-2.5 inset-x-0 text-center text-[11px] font-mono-tabular text-[#52525B]/80 dark:text-white/45">
              Drag or click any card · Revolves continuously
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#F5F4F0]/70 dark:bg-[#13161E] border border-black/8 dark:border-white/10 p-5 sm:p-6 flex flex-col justify-between min-h-[220px] sm:min-h-[290px]">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                <span>
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(CAROUSEL_STATS.length).padStart(2, '0')}
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <span>{activeSlide.tag}</span>
                </span>
                <span className="font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                  {activeSlide.metric}
                </span>
              </div>
              <h3 className="text-lg sm:text-2xl font-semibold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6]">
                {activeSlide.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                {activeSlide.detail}
              </p>
            </div>

            <div className="space-y-3 pt-4 mt-4 border-t border-black/8 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
                {activeSlide.tags.map((tag, i) => (
                  <span key={tag} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <span>{tag}</span>
                  </span>
                ))}
              </div>

              <div
                className="flex items-center gap-1.5"
                role="tablist"
                aria-label="Select carousel milestone slide"
              >
                {CAROUSEL_STATS.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={activeIndex === idx}
                    aria-label={`Show ${slide.tag}`}
                    onClick={() => handleJumpToSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                      activeIndex === idx
                        ? 'w-6 bg-[#2563EB] dark:bg-[#3B82F6]'
                        : 'w-1.5 bg-black/20 dark:bg-white/20 hover:bg-[#2563EB]/60 dark:hover:bg-[#60A5FA]/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
