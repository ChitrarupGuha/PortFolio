import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  CAPABILITIES,
  OwnerProfile,
  SKILL_GROUPS,
  STUDIO_METRICS,
} from '../data/portfolioData';
import {
  CapabilityPart,
  computeScrollAssemblyProgress,
  easeOutQuint,
  formatMetricStep,
  getCapabilityPartTransform,
} from '../utils/assemblyField';
import VoxelSectionAssembler from './VoxelSectionAssembler';

interface PracticeSectionProps {
  profile: OwnerProfile;
  theme?: 'dark' | 'light';
}

const MARQUEE_TEXT =
  'NucleiMapper · Gesturizer · AccuHealth Diagnostics · Python & SQL · Computer Vision · Clinical Lab Science · ';

const REPLAY_DURATION_MS = 1450;
const METRIC_COUNT_DURATION_MS = 1350;

function getBlockStyle(progress: number, start: number, end: number) {
  const raw = (progress - start) / Math.max(0.01, end - start);
  const t = easeOutQuint(Math.max(0, Math.min(1, raw)));
  const y = (1 - t) * 30;
  const scale = 0.955 + 0.045 * t;
  const opacity = 0.05 + 0.95 * t;
  return {
    opacity: t >= 0.999 ? 1 : Number(opacity.toFixed(3)),
    transform:
      t >= 0.999 ? 'none' : `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
    willChange: t >= 0.999 ? ('auto' as const) : ('transform, opacity' as const),
  };
}

function getRowPartStyle(progress: number, rowIndex: number, part: CapabilityPart) {
  const st = getCapabilityPartTransform(progress, rowIndex, part);
  if (part === 'divider') {
    return {
      opacity: st.settled ? 1 : Number(st.opacity.toFixed(3)),
      transform: st.settled ? 'none' : `scaleX(${st.scale.toFixed(3)})`,
      transformOrigin: 'left center',
      willChange: st.settled ? ('auto' as const) : ('transform, opacity' as const),
    };
  }
  return {
    opacity: st.settled ? 1 : Number(st.opacity.toFixed(3)),
    transform: st.settled
      ? 'none'
      : `translate3d(${st.tx.toFixed(1)}px, ${st.ty.toFixed(1)}px, 0) rotate(${st.rotateDeg.toFixed(2)}deg) scale(${st.scale.toFixed(3)})`,
    willChange: st.settled ? ('auto' as const) : ('transform, opacity' as const),
  };
}

export default function PracticeSection({
  profile,
  theme = 'dark',
}: PracticeSectionProps) {
  const assemblyRef = useRef<HTMLDivElement | null>(null);
  const metricsRef = useRef<HTMLDivElement | null>(null);

  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const replayActiveRef = useRef(false);

  const metricsRafRef = useRef<number | null>(null);
  const metricsInViewRef = useRef(false);

  const [progress, setProgress] = useState(0);
  const [buildState, setBuildState] = useState<'scrambled' | 'building' | 'assembled'>('scrambled');
  const [metricProgress, setMetricProgress] = useState(0);

  const syncBuildState = useCallback((val: number) => {
    if (val >= 0.985) setBuildState('assembled');
    else if (val <= 0.04) setBuildState('scrambled');
    else setBuildState('building');
  }, []);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopMetricsRaf = useCallback(() => {
    if (metricsRafRef.current !== null) {
      window.cancelAnimationFrame(metricsRafRef.current);
      metricsRafRef.current = null;
    }
  }, []);

  const triggerMetricsCountUp = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stopMetricsRaf();
    if (prefersReduced) {
      setMetricProgress(1);
      return;
    }
    setMetricProgress(0);
    const startTs = performance.now();
    const tick = (now: number) => {
      const next = Math.min(1, (now - startTs) / METRIC_COUNT_DURATION_MS);
      setMetricProgress(next);
      if (next < 1) {
        metricsRafRef.current = window.requestAnimationFrame(tick);
      } else {
        metricsRafRef.current = null;
      }
    };
    metricsRafRef.current = window.requestAnimationFrame(tick);
  }, [stopMetricsRaf]);

  const startScrollLerpLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    const step = () => {
      if (replayActiveRef.current) {
        rafRef.current = null;
        return;
      }
      const current = currentProgressRef.current;
      const target = targetProgressRef.current;
      const delta = target - current;

      if (Math.abs(delta) < 0.004) {
        currentProgressRef.current = target;
        setProgress(target);
        syncBuildState(target);
        rafRef.current = null;
        return;
      }

      const next = current + delta * 0.22;
      currentProgressRef.current = next;
      setProgress(next);
      syncBuildState(next);
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [syncBuildState]);

  const triggerReplay = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    stopRaf();
    if (prefersReduced) {
      replayActiveRef.current = false;
      currentProgressRef.current = 1;
      targetProgressRef.current = 1;
      setProgress(1);
      setBuildState('assembled');
      triggerMetricsCountUp();
      return;
    }

    replayActiveRef.current = true;
    currentProgressRef.current = 0;
    setProgress(0);
    setBuildState('building');
    triggerMetricsCountUp();

    const startTs = performance.now();
    const step = (now: number) => {
      const next = Math.min(1, (now - startTs) / REPLAY_DURATION_MS);
      currentProgressRef.current = next;
      setProgress(next);
      if (next < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        replayActiveRef.current = false;
        // Re-sync gently against current scroll target once replay finishes
        if (assemblyRef.current) {
          const rect = assemblyRef.current.getBoundingClientRect();
          targetProgressRef.current = computeScrollAssemblyProgress(
            rect.top,
            rect.bottom,
            window.innerHeight
          );
          if (Math.abs(targetProgressRef.current - 1) > 0.01) {
            startScrollLerpLoop();
            return;
          }
        }
        setBuildState('assembled');
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  }, [startScrollLerpLoop, stopRaf, triggerMetricsCountUp]);

  // Continuous reversible scroll-driven scramble / assemble / disintegrate / recreate
  useEffect(() => {
    const el = assemblyRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      currentProgressRef.current = 1;
      targetProgressRef.current = 1;
      setProgress(1);
      setBuildState('assembled');
      return;
    }

    const updateFromScroll = () => {
      if (replayActiveRef.current) {
        // Yield immediately back to live scroll control if the user scrolls mid-replay
        replayActiveRef.current = false;
        stopRaf();
      }
      const rect = el.getBoundingClientRect();
      const target = computeScrollAssemblyProgress(
        rect.top,
        rect.bottom,
        window.innerHeight
      );
      targetProgressRef.current = target;
      startScrollLerpLoop();
    };

    // Set initial position cleanly without lag on load
    const initialRect = el.getBoundingClientRect();
    const initialVal = computeScrollAssemblyProgress(
      initialRect.top,
      initialRect.bottom,
      window.innerHeight
    );
    currentProgressRef.current = initialVal;
    targetProgressRef.current = initialVal;
    setProgress(initialVal);
    syncBuildState(initialVal);

    window.addEventListener('scroll', updateFromScroll, { passive: true });
    window.addEventListener('resize', updateFromScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateFromScroll);
      window.removeEventListener('resize', updateFromScroll);
      stopRaf();
    };
  }, [startScrollLerpLoop, stopRaf, syncBuildState]);

  // Re-trigger growing count-up whenever the metrics row enters/re-enters view
  useEffect(() => {
    const el = metricsRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setMetricProgress(1);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible && !metricsInViewRef.current) {
          metricsInViewRef.current = true;
          triggerMetricsCountUp();
        } else if (!isVisible && metricsInViewRef.current) {
          metricsInViewRef.current = false;
          stopMetricsRaf();
          setMetricProgress(0);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      stopMetricsRaf();
    };
  }, [stopMetricsRaf, triggerMetricsCountUp]);

  const headerStyle = getBlockStyle(progress, 0.08, 0.72);
  const imageStyle = getBlockStyle(progress, 0.2, 0.86);

  return (
    <section
      id="practice"
      data-testid="practice-section"
      data-assembly-state={buildState}
      data-assembly-progress={progress.toFixed(2)}
      className="relative z-10 border-t border-black/8 dark:border-white/10 overflow-x-clip"
    >
      {/* Editorial Marquee Divider */}
      <div className="overflow-hidden border-b border-black/8 dark:border-white/10 py-5 select-none">
        <div className="flex w-max animate-marquee">
          <p className="font-editorial italic text-2xl sm:text-3xl text-[#0C0D10]/75 dark:text-[#F4F4F6]/75 whitespace-nowrap pr-4">
            {MARQUEE_TEXT}
            {MARQUEE_TEXT}
          </p>
          <p
            aria-hidden="true"
            className="font-editorial italic text-2xl sm:text-3xl text-[#0C0D10]/75 dark:text-[#F4F4F6]/75 whitespace-nowrap pr-4"
          >
            {MARQUEE_TEXT}
            {MARQUEE_TEXT}
          </p>
        </div>
      </div>

      {/* Dual-Track Education, Clinical Lab & Capabilities */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        {/* Scroll-linked Reversible Voxel Assembly Block */}
        <div
          ref={assemblyRef}
          data-testid="practice-assembly-block"
          className="relative"
        >
          <VoxelSectionAssembler
            progress={progress}
            theme={theme}
            active={buildState !== 'assembled'}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* Left Column */}
            <div className="lg:col-span-5 space-y-5">
              <div style={headerStyle} className="space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-mono-tabular text-[#2563EB] dark:text-[#60A5FA]">
                    Journey & Clinical Foundation
                  </p>
                  <button
                    type="button"
                    onClick={triggerReplay}
                    aria-label="Replay section build animation"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-black/10 dark:border-white/12 bg-white/75 dark:bg-[#0E0F14]/80 text-[11px] font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] hover:border-[#2563EB] dark:hover:border-[#60A5FA] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Replay</span>
                  </button>
                </div>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#0C0D10] dark:text-[#F4F4F6]"
                >
                  Bridging laboratory bench science with AI & analytics.
                </h2>
                <p className="text-base leading-relaxed text-[#52525B] dark:text-[#A1A1AA]">
                  Based in {profile.location},{' '}
                  <span className="text-[#0C0D10] dark:text-[#F4F4F6] font-medium">
                    {profile.name}
                  </span>{' '}
                  ({profile.brand}) has pursued both BCA and DMLT tracks since 2024—pairing
                  software engineering with six months of hands-on AccuHealth clinical
                  diagnostic experience.
                </p>
              </div>

              <div
                style={imageStyle}
                className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/12 aspect-[16/10] bg-[#ECEAE4] dark:bg-[#15171E]"
              >
                <img
                  src="/src/assets/images/about_studio_desk_1798292973355.jpg"
                  alt="Workspace combining clinical microscopy notes and engineering monitors"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Column: 01–04 Numbered Dual-Track List with Multi-Axis Fly-In Construction */}
            <div className="lg:col-span-7">
              {CAPABILITIES.map((cap, idx) => (
                <div
                  key={cap.number}
                  data-testid={`capability-row-${cap.number}`}
                  className="relative py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <div
                    aria-hidden="true"
                    style={getRowPartStyle(progress, idx, 'divider')}
                    className="pointer-events-none absolute top-0 left-0 right-0 h-px bg-black/10 dark:bg-white/10"
                  />
                  <span
                    data-testid={`capability-index-${cap.number}`}
                    style={getRowPartStyle(progress, idx, 'index')}
                    className="sm:col-span-2 inline-block font-mono-tabular text-xs text-[#2563EB] dark:text-[#60A5FA]"
                  >
                    {cap.number}.
                  </span>
                  <h3
                    data-testid={`capability-title-${cap.number}`}
                    style={getRowPartStyle(progress, idx, 'title')}
                    className="sm:col-span-4 text-base font-semibold text-[#0C0D10] dark:text-[#F4F4F6]"
                  >
                    {cap.title}
                  </h3>
                  <p
                    data-testid={`capability-desc-${cap.number}`}
                    style={getRowPartStyle(progress, idx, 'description')}
                    className="sm:col-span-6 text-sm leading-relaxed text-[#52525B] dark:text-[#A1A1AA]"
                  >
                    {cap.description}
                  </p>
                </div>
              ))}
              <div
                aria-hidden="true"
                style={getRowPartStyle(progress, CAPABILITIES.length - 1, 'divider')}
                className="pointer-events-none h-px w-full bg-black/10 dark:bg-white/10"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Centered & Ordered Quantitative Proof Row with Growing Count-Up */}
        <div
          ref={metricsRef}
          data-testid="studio-metrics-row"
          data-metric-progress={metricProgress.toFixed(2)}
          className="mt-20 pt-12 border-t border-black/10 dark:border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {STUDIO_METRICS.map((metric, idx) => {
            // Subtle left-to-right stagger so metrics grow in sequence (6 mo, 7, 10+, 89.81%)
            const localProgress = Math.max(
              0,
              Math.min(1, (metricProgress - idx * 0.08) / (1 - idx * 0.08))
            );
            const displayValue = formatMetricStep(metric, localProgress);
            return (
              <div
                key={metric.label}
                data-testid={`metric-card-${idx}`}
                className="flex flex-col items-center justify-center text-center"
              >
                <p
                  data-testid={`metric-value-${idx}`}
                  className="text-3xl sm:text-4xl font-semibold tracking-tight font-mono-tabular text-[#0C0D10] dark:text-[#F4F4F6] text-center"
                >
                  {displayValue}
                </p>
                <p className="mt-2 text-xs text-[#52525B] dark:text-[#A1A1AA] text-center">
                  {metric.label}
                </p>
              </div>
            );
          })}
        </div>

        {/* Skills & Certifications Clean Index */}
        <div className="mt-20 pt-12 border-t border-black/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {SKILL_GROUPS.map((group) => (
            <div key={group.id} className="space-y-4">
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-black/10 dark:border-white/10">
                <h3 className="text-sm font-semibold text-[#0C0D10] dark:text-[#F4F4F6]">
                  {group.title}
                </h3>
                <span className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
                  {group.countLabel}
                </span>
              </div>
              <ul className="space-y-2 text-xs text-[#52525B] dark:text-[#A1A1AA]">
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="text-[#0C0D10]/90 dark:text-[#F4F4F6]/90">
                      {item.name}
                    </span>
                    {item.note && (
                      <span className="font-mono-tabular text-[11px] text-[#2563EB] dark:text-[#60A5FA]">
                        {item.note}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
