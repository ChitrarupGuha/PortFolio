import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Moon,
  Sun,
} from 'lucide-react';
import { OwnerProfile, PortfolioProject } from '../data/portfolioData';
import {
  CloudNode,
  clamp01,
  computeTunnelCardTransform,
  generateSpatialNodes,
  projectCloudNode,
} from '../utils/spatialMath';
import { imageSourceToCloudNodes } from '../utils/portraitSampler';
import { getActiveChapterLabel, getTimelineLabel } from '../utils/portfolioLogic';
import GamePreviewCanvas from './games/GamePreviewCanvas';

interface SpatialShowcaseProps {
  profile: OwnerProfile;
  projects: PortfolioProject[];
  theme: 'dark' | 'light';
  onToggleTheme: (next: 'dark' | 'light') => void;
  onSelectProject: (project: PortfolioProject) => void;
}

const DARK_PALETTE = [
  'rgba(244, 244, 246, 0.94)',
  'rgba(147, 197, 253, 0.88)',
  'rgba(96, 165, 250, 0.85)',
  'rgba(161, 161, 170, 0.7)',
  'rgba(129, 140, 248, 0.82)',
  'rgba(50, 199, 102, 0.76)',
];

const LIGHT_PALETTE = [
  'rgba(12, 13, 16, 0.85)',
  'rgba(37, 99, 235, 0.82)',
  'rgba(59, 130, 246, 0.75)',
  'rgba(82, 82, 91, 0.58)',
  'rgba(79, 70, 229, 0.74)',
  'rgba(5, 150, 105, 0.76)',
];

function formatCityClock(timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone,
      hour12: false,
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  }
}

export default function SpatialShowcase({
  profile,
  projects,
  theme,
  onToggleTheme,
  onSelectProject,
}: SpatialShowcaseProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [viewportSize, setViewportSize] = useState({ width: 1440, height: 900 });
  const [clock, setClock] = useState(() => formatCityClock(profile.timezone));
  const [portraitNodes, setPortraitNodes] = useState<CloudNode[] | null>(null);

  const progressRef = useRef(0);
  const themeRef = useRef(theme);
  const reducedMotionRef = useRef(false);
  const autoYawRef = useRef(0);
  const swingPhaseRef = useRef(0);
  const yawReadoutRef = useRef<HTMLSpanElement | null>(null);

  themeRef.current = theme;

  const fallbackNodes = useMemo(() => generateSpatialNodes(960, 27807157), []);
  const cloudNodes = portraitNodes && portraitNodes.length > 0 ? portraitNodes : fallbackNodes;
  const hasPortraitMosaic = Boolean(portraitNodes && portraitNodes.length > 0);

  useEffect(() => {
    let active = true;
    if (!profile.portraitDataUrl) {
      setPortraitNodes(null);
      return;
    }
    imageSourceToCloudNodes(profile.portraitDataUrl, 62, true)
      .then((nodes) => {
        if (active && nodes.length > 0) {
          setPortraitNodes(nodes);
        }
      })
      .catch(() => {
        if (active) setPortraitNodes(null);
      });
    return () => {
      active = false;
    };
  }, [profile.portraitDataUrl]);

  useEffect(() => {
    setClock(formatCityClock(profile.timezone));
    const timer = window.setInterval(() => {
      setClock(formatCityClock(profile.timezone));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [profile.timezone]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', onMqChange);

    const handleScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const next = clamp01(raw);
      progressRef.current = next;
      setScrollProgress(next);
    };

    const handleResize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      handleScroll();
    };

    handleResize();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrame = 0;
    let prevTick = performance.now();
    let isSectionVisible = true;

    const render = (now: number) => {
      if (!isSectionVisible || document.hidden) {
        rafId = 0;
        return;
      }
      if (now - lastFrame < 28) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      const dtSec = Math.min(0.1, Math.max(0, (now - prevTick) / 1000));
      prevTick = now;
      lastFrame = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (hasPortraitMosaic && !reducedMotionRef.current) {
        // Pure autonomous half-closed pendulum swing across front center (-10.6° <-> 0° <-> +10.6°)
        swingPhaseRef.current = (swingPhaseRef.current + dtSec * 1.15) % (Math.PI * 2);
        autoYawRef.current = Math.sin(swingPhaseRef.current) * 0.185;
      } else if (reducedMotionRef.current) {
        autoYawRef.current = 0;
      }

      const prog = progressRef.current;
      const isDark = themeRef.current === 'dark';
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      const totalYaw = hasPortraitMosaic
        ? autoYawRef.current
        : reducedMotionRef.current
          ? 0
          : now * 0.00018;

      const totalPitch = 0;

      const signedDeg = Math.round(totalYaw * (180 / Math.PI));
      if (containerRef.current) {
        const deg = ((signedDeg % 360) + 360) % 360;
        containerRef.current.setAttribute('data-spin-deg', String(deg));
        containerRef.current.setAttribute('data-swing-deg', String(signedDeg));
      }
      if (yawReadoutRef.current) {
        yawReadoutRef.current.textContent = `YAW ${signedDeg >= 0 ? '+' : ''}${signedDeg}°`;
      }

      const morphFactor = Math.min(1, prog * 2.4);
      const hudAlpha = hasPortraitMosaic ? Math.max(0, 1 - morphFactor * 2.2) : 0;
      const isPhone = width < 640;
      const hudCx = width * 0.5;
      const hudCy = height * (isPhone ? 0.37 : 0.4);
      const hudRadius = Math.min(width, height) * (isPhone ? 0.195 : 0.255);

      // Subtle architectural cross-arc geometry + futuristic holographic optical frame
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(12, 13, 16, 0.08)';
      ctx.lineWidth = 1;
      const arcShift = prog * 180;
      ctx.beginPath();
      ctx.moveTo(width * 0.28 - arcShift * 0.25, height * 0.14);
      ctx.quadraticCurveTo(width * 0.34, height * 0.56, width * 0.06, height * 0.88);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, height * 0.72);
      ctx.quadraticCurveTo(
        width * 0.26,
        height * 0.58 - arcShift * 0.12,
        width * 0.5,
        height * 0.36
      );
      ctx.stroke();

      if (hudAlpha > 0.02) {
        const cyanRing = isDark
          ? `rgba(56, 189, 248, ${(0.22 * hudAlpha).toFixed(3)})`
          : `rgba(37, 99, 235, ${(0.2 * hudAlpha).toFixed(3)})`;
        const emeraldRing = isDark
          ? `rgba(50, 199, 102, ${(0.2 * hudAlpha).toFixed(3)})`
          : `rgba(5, 150, 105, ${(0.18 * hudAlpha).toFixed(3)})`;

        // Outer segmented orbital ring
        const rotA = reducedMotionRef.current ? 0 : now * 0.00028;
        ctx.strokeStyle = cyanRing;
        ctx.lineWidth = 1.15;
        ctx.setLineDash([hudRadius * 0.34, hudRadius * 0.18, hudRadius * 0.1, hudRadius * 0.18]);
        ctx.beginPath();
        ctx.arc(hudCx, hudCy, hudRadius * 1.14, rotA, rotA + Math.PI * 2);
        ctx.stroke();

        // Counter-rotating inner precision arc
        const rotB = reducedMotionRef.current ? 0 : -now * 0.00042;
        ctx.strokeStyle = emeraldRing;
        ctx.lineWidth = 1;
        ctx.setLineDash([hudRadius * 0.14, hudRadius * 0.26]);
        ctx.beginPath();
        ctx.arc(hudCx, hudCy, hudRadius * 0.98, rotB, rotB + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Cardinal tick markers around portrait horizon
        ctx.strokeStyle = isDark
          ? `rgba(148, 163, 184, ${(0.24 * hudAlpha).toFixed(3)})`
          : `rgba(15, 23, 42, ${(0.18 * hudAlpha).toFixed(3)})`;
        for (let t = 0; t < 12; t++) {
          const ang = (t / 12) * Math.PI * 2;
          const innerR = hudRadius * (t % 3 === 0 ? 1.18 : 1.2);
          const outerR = hudRadius * (t % 3 === 0 ? 1.26 : 1.23);
          ctx.beginPath();
          ctx.moveTo(hudCx + Math.cos(ang) * innerR, hudCy + Math.sin(ang) * innerR);
          ctx.lineTo(hudCx + Math.cos(ang) * outerR, hudCy + Math.sin(ang) * outerR);
          ctx.stroke();
        }

        // Four sleek holographic targeting brackets
        const boxW = hudRadius * 1.12;
        const boxH = hudRadius * 1.28;
        const corner = Math.max(10, hudRadius * 0.13);
        ctx.strokeStyle = isDark
          ? `rgba(56, 189, 248, ${(0.34 * hudAlpha).toFixed(3)})`
          : `rgba(37, 99, 235, ${(0.3 * hudAlpha).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        const corners: Array<[number, number, number, number]> = [
          [hudCx - boxW, hudCy - boxH, 1, 1],
          [hudCx + boxW, hudCy - boxH, -1, 1],
          [hudCx - boxW, hudCy + boxH, 1, -1],
          [hudCx + boxW, hudCy + boxH, -1, -1],
        ];
        for (const [cx0, cy0, sx, sy] of corners) {
          ctx.beginPath();
          ctx.moveTo(cx0, cy0 + sy * corner);
          ctx.lineTo(cx0, cy0);
          ctx.lineTo(cx0 + sx * corner, cy0);
          ctx.stroke();
        }
      }
      ctx.restore();

      const projected: Array<{
        x: number;
        y: number;
        w: number;
        h: number;
        alpha: number;
        depth: number;
        color: string;
        sideColor?: string;
        isCardTile: boolean;
      }> = [];

      const volumeFade = Math.max(0, 1 - morphFactor * 3.4);
      const portraitTunnelAlpha = hasPortraitMosaic ? 1 - morphFactor * 0.72 : 1;
      const portraitTunnelScale = hasPortraitMosaic ? 1 - morphFactor * 0.38 : 1;

      const yawArg = 0;
      for (let i = 0; i < cloudNodes.length; i++) {
        const node = cloudNodes[i];
        if (node.isVolumeFill && volumeFade <= 0.02) continue;
        const pt = projectCloudNode(
          node,
          prog,
          yawArg,
          totalPitch,
          width,
          height,
          totalYaw
        );
        if (!pt.visible) continue;
        const nodeAlpha =
          pt.alpha *
          (node.isVolumeFill ? volumeFade : portraitTunnelAlpha);
        if (nodeAlpha <= 0.02) continue;
        const baseW =
          node.size *
          Math.min(2.4, Math.max(0.45, pt.scale)) *
          portraitTunnelScale;
        projected.push({
          x: pt.x,
          y: pt.y,
          w: baseW,
          h: baseW * node.aspect,
          alpha: nodeAlpha,
          depth: pt.depth,
          color: node.customColor ?? palette[node.hueIndex % palette.length],
          sideColor: node.sideColor,
          isCardTile: node.isCardTile,
        });
      }

      // Full painter's back-to-front depth sort for solid 360-degree 3D volume occlusion
      projected.sort((a, b) => b.depth - a.depth);

      const sinYaw = Math.sin(totalYaw);
      const absCosYaw = Math.abs(Math.cos(totalYaw));
      let lastAlpha = -1;
      for (let i = 0; i < projected.length; i++) {
        const item = projected[i];
        const qAlpha = Math.round(item.alpha * 16) / 16;
        if (qAlpha !== lastAlpha) {
          ctx.globalAlpha = qAlpha;
          lastAlpha = qAlpha;
        }
        if (item.isCardTile && item.w >= 1.6) {
          const rw = Math.max(1, Math.round(item.w));
          const rh = Math.max(1, Math.round(item.h));
          const rx = Math.round(item.x - rw * 0.5);
          const ry = Math.round(item.y - rh * 0.5);
          if (item.sideColor && item.w >= 2.2 && absCosYaw > 0.24) {
            const extrudeX = Math.round(-sinYaw * absCosYaw * rw * 0.38);
            const extrudeY = Math.round(absCosYaw * rh * 0.14);
            ctx.fillStyle = item.sideColor;
            ctx.fillRect(rx + extrudeX, ry + extrudeY, rw, rh);
          }
          ctx.fillStyle = item.color;
          ctx.fillRect(rx, ry, rw, rh);
        } else {
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(item.x, item.y, Math.max(1.1, item.w * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      if (hudAlpha > 0.04 && !reducedMotionRef.current) {
        const scanPhase = ((now * 0.00045) % 1) * 2 - 1;
        const scanY = hudCy + scanPhase * hudRadius * 1.15;
        const scanHalfW = Math.sqrt(Math.max(0, 1 - scanPhase * scanPhase)) * hudRadius * 0.92;
        if (scanHalfW > 6) {
          const grad = ctx.createLinearGradient(hudCx - scanHalfW, scanY, hudCx + scanHalfW, scanY);
          const scanColor = isDark ? '56, 189, 248' : '37, 99, 235';
          grad.addColorStop(0, `rgba(${scanColor}, 0)`);
          grad.addColorStop(0.5, `rgba(${scanColor}, ${(0.22 * hudAlpha).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${scanColor}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(hudCx - scanHalfW, scanY);
          ctx.lineTo(hudCx + scanHalfW, scanY);
          ctx.stroke();
        }
      }

      if (!reducedMotionRef.current && isSectionVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (rafId || !isSectionVisible || document.hidden || reducedMotionRef.current) return;
      prevTick = performance.now();
      lastFrame = 0;
      rafId = window.requestAnimationFrame(render);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        isSectionVisible = entries.some((entry) => entry.isIntersecting);
        if (isSectionVisible) {
          startLoop();
          if (reducedMotionRef.current) {
            render(performance.now());
          }
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    if (containerRef.current) {
      io.observe(containerRef.current);
    }

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = window.requestAnimationFrame(render);
    return () => {
      stopLoop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [cloudNodes, hasPortraitMosaic, theme]);

  const heroOpacity = Math.max(0, 1 - scrollProgress * 9.5);
  const tunnelLabelOpacity =
    scrollProgress > 0.14 && scrollProgress < 0.92
      ? Math.min(1, (scrollProgress - 0.14) * 6, (0.92 - scrollProgress) * 6)
      : 0;

  const activePeriodLabel = getTimelineLabel(scrollProgress);
  const activeChapter = getActiveChapterLabel(scrollProgress);

  const handleExploreWork = () => {
    const el = containerRef.current;
    if (!el) return;
    const targetY = el.offsetTop + window.innerHeight * 0.72;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  return (
    <section
      id="spatial"
      ref={containerRef}
      data-testid="spatial-showcase"
      data-scroll-progress={scrollProgress.toFixed(3)}
      data-portrait-mode={hasPortraitMosaic ? 'custom-photo' : 'constellation'}
      data-spin-enabled={hasPortraitMosaic ? 'true' : 'false'}
      className="relative min-h-[250vh] pt-16"
    >
      {/* Sticky 100vh Spatial Viewport (Passive half-closed autonomous swing; zero pointer drag) */}
      <div
        className="sticky top-16 h-[calc(100vh-4rem)] w-full overflow-hidden flex flex-col justify-between touch-pan-y"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,0.08),transparent_55%)] dark:bg-[radial-gradient(circle_at_50%_40%,rgba(59,130,246,0.22),rgba(148,163,184,0.08)_24%,transparent_54%)]"
        />

        {/* Interactive 3D Spatial Canvas */}
        <canvas
          ref={canvasRef}
          data-testid="spatial-canvas"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        {/* Flying 3D Exhibition Plates along the Z-corridor */}
        <div
          aria-label="Spatial project archive fly-through"
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
        >
          {projects.map((project) => {
            const tr = computeTunnelCardTransform(
              project.tunnelDepth,
              project.tunnelLane,
              project.tunnelElevation,
              scrollProgress,
              viewportSize.width,
              viewportSize.height
            );
            if (!tr.visible) return null;

            return (
              <button
                key={project.id}
                type="button"
                onClick={() => onSelectProject(project)}
                style={{
                  transform: `translate3d(${tr.xPx.toFixed(1)}px, ${tr.yPx.toFixed(1)}px, 0) scale(${tr.scale.toFixed(3)})`,
                  opacity: tr.opacity,
                  zIndex: tr.zIndex,
                }}
                className="pointer-events-auto absolute w-52 sm:w-72 rounded-xl overflow-hidden border border-black/12 dark:border-white/15 bg-white/90 dark:bg-[#0E0F14]/90 backdrop-blur-md text-left shadow-xl transition-[border-color] duration-150 hover:border-[#2563EB] dark:hover:border-[#60A5FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] group"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#ECEAE4] dark:bg-[#15171E]">
                  {project.playableId ? (
                    <GamePreviewCanvas gameId={project.playableId} />
                  ) : (
                    <img
                      src={project.image}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <span className="absolute bottom-2 left-3 font-mono-tabular text-[11px] text-white/90">
                    {project.index} · {project.year}
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-xs sm:text-sm font-semibold text-[#0C0D10] dark:text-[#F4F4F6] truncate">
                    {project.title}
                  </p>
                  <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate mt-0.5">
                    {project.client} · {project.category}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mid-Scroll Spatial Fly-Through Banner */}
        <div
          style={{ opacity: tunnelLabelOpacity }}
          className="pointer-events-none relative z-20 max-w-7xl mx-auto w-full px-6 pt-6 flex items-center justify-between"
        >
          <div className="text-xs font-mono-tabular text-[#52525B] dark:text-[#A1A1AA]">
            <span>{activeChapter}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Click any floating plate to inspect</span>
          </div>
          <div className="text-xs font-mono-tabular text-[#0C0D10] dark:text-[#F4F4F6] whitespace-nowrap">
            {activePeriodLabel}
          </div>
        </div>

        {/* Hero Editorial Overlay */}
        <div
          style={{
            opacity: heroOpacity,
            pointerEvents: heroOpacity < 0.15 ? 'none' : 'auto',
          }}
          className="relative z-20 max-w-7xl mx-auto w-full h-full px-4 sm:px-6 py-4 sm:py-6 flex flex-col justify-between transition-opacity duration-150"
        >
          {/* Editorial Studio Meta Strip + Theme Switcher */}
          <div className="flex flex-wrap items-start justify-between gap-3 text-[11px] sm:text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
              <div>
                <p className="text-[#52525B] dark:text-[#A1A1AA]">Currently</p>
                <p className="font-medium text-[#0C0D10] dark:text-[#F4F4F6] mt-0.5">
                  {profile.role}
                </p>
              </div>
              <div>
                <p className="text-[#52525B] dark:text-[#A1A1AA]">Based in</p>
                <p className="font-medium text-[#0C0D10] dark:text-[#F4F4F6] mt-0.5 font-mono-tabular">
                  {profile.location} ({clock})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                role="group"
                aria-label="Color theme mode"
                className="inline-flex items-center p-1 rounded-lg border border-black/12 dark:border-white/15 bg-white/75 dark:bg-[#0E0F14]/80 backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => onToggleTheme('dark')}
                  aria-pressed={theme === 'dark'}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    theme === 'dark'
                      ? 'bg-[#0C0D10] text-white dark:bg-[#F4F4F6] dark:text-[#060608]'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleTheme('light')}
                  aria-pressed={theme === 'light'}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    theme === 'light'
                      ? 'bg-[#0C0D10] text-white dark:bg-[#F4F4F6] dark:text-[#060608]'
                      : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#0C0D10] dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Light</span>
                </button>
              </div>
            </div>
          </div>

          {/* Lower Hero Lead + Actions + Sweeping Display Name */}
          <div className="mt-auto pb-14 sm:pb-2 flex flex-col gap-3 sm:gap-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6">
              <div className="max-w-md space-y-2.5 rounded-xl bg-[#F5F4F0]/65 dark:bg-[#060608]/65 backdrop-blur-sm p-3 sm:p-0 sm:bg-transparent sm:dark:bg-transparent sm:backdrop-blur-none">
                <p className="text-xs sm:text-base leading-relaxed text-[#0C0D10]/90 dark:text-[#F4F4F6]/90">
                  {profile.bio}
                </p>
                {hasPortraitMosaic && (
                  <div className="flex items-center">
                    <span
                      ref={yawReadoutRef}
                      data-testid="hero-yaw-readout"
                      className="pointer-events-none select-none inline-flex items-center px-2.5 py-1 rounded-md border border-sky-500/25 bg-sky-500/10 dark:bg-sky-400/10 font-mono-tabular text-[11px] text-[#2563EB] dark:text-[#7DD3FC] whitespace-nowrap shrink-0"
                    >
                      YAW +0°
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 self-start md:self-end">
                <button
                  type="button"
                  onClick={handleExploreWork}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full border border-black/20 dark:border-white/25 bg-white/65 dark:bg-black/45 backdrop-blur-md text-xs sm:text-sm font-medium text-[#0C0D10] dark:text-[#F4F4F6] hover:border-[#2563EB] dark:hover:border-[#60A5FA] hover:bg-[#2563EB] hover:text-white dark:hover:bg-[#3B82F6] dark:hover:text-white transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  <span>Explore the work</span>
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Signature Oversized Italic Serif Display Wordmark */}
            <h1
              style={{ textWrap: 'balance' }}
              className="font-editorial italic font-semibold tracking-tight leading-[0.9] text-[clamp(2.2rem,9.2vw,9.5rem)] text-[#0C0D10] dark:text-[#F4F4F6] select-none"
            >
              {profile.name}
            </h1>
          </div>
        </div>
      </div>

      {/* Persistent Compact Bottom-Right Spatial HUD */}
      <div
        data-testid="timeline-hud"
        className="fixed bottom-4 right-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full border border-black/10 dark:border-white/15 bg-[#F5F4F0]/85 dark:bg-[#0E0F14]/85 backdrop-blur-md text-[11px] sm:text-xs shadow-sm max-w-[calc(100vw-2rem)]"
      >
        <span
          data-testid="timeline-period"
          className="font-mono-tabular text-[#52525B] dark:text-[#A1A1AA] px-1 whitespace-nowrap"
        >
          {activePeriodLabel}
        </span>
        <span className="text-black/15 dark:text-white/15" aria-hidden="true">
          |
        </span>
        <span className="font-mono-tabular text-[#0C0D10] dark:text-[#F4F4F6] w-9 text-right whitespace-nowrap">
          {Math.round(scrollProgress * 100)}%
        </span>
        <button
          type="button"
          onClick={() => onToggleTheme(theme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="ml-1 inline-flex items-center justify-center w-7 h-7 rounded-full bg-black/5 dark:bg-white/10 text-[#0C0D10] dark:text-[#F4F4F6] hover:bg-[#2563EB] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </section>
  );
}
