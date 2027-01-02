import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { calcWindCoefficients, clampDtScale } from '../../utils/gameHelpers';

type ObstacleShape = 'airfoil' | 'cylinder' | 'plate';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface WindTunnelMiniProps {
  resetSignal: number;
}

export default function WindTunnelMini({ resetSignal }: WindTunnelMiniProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shape, setShape] = useState<ObstacleShape>('airfoil');
  const [speed, setSpeed] = useState(24);
  const [angle, setAngle] = useState(6);
  const [running, setRunning] = useState(true);
  const [probeReadout, setProbeReadout] = useState<{ speedRatio: string; regime: string }>({
    speedRatio: '1.18x',
    regime: 'Streamlined',
  });

  const paramsRef = useRef({ shape: 'airfoil' as ObstacleShape, speed: 24, angle: 6, running: true });
  const resetFlagRef = useRef(0);
  const logicalSizeRef = useRef({ w: 600, h: 260 });
  const probeRef = useRef<{ rx: number; ry: number; active: boolean }>({ rx: 0.42, ry: 0.36, active: true });

  useEffect(() => {
    paramsRef.current = { shape, speed, angle, running };
  }, [shape, speed, angle, running]);

  useEffect(() => {
    if (resetSignal > 0) {
      setShape('airfoil');
      setSpeed(24);
      setAngle(6);
      setRunning(true);
      probeRef.current = { rx: 0.42, ry: 0.36, active: true };
      resetFlagRef.current += 1;
    }
  }, [resetSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const count = 170;
    let particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(280, parent.clientWidth);
      const h = Math.max(210, Math.min(310, Math.round(parent.clientWidth * 0.44)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      logicalSizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const seed = () => {
      const { w, h } = logicalSizeRef.current;
      particles = Array.from({ length: count }, (_, i) => ({
        x: (i / count) * w,
        y: (i * 29) % h,
        vx: 2.5,
        vy: 0,
        life: 0.4 + Math.random() * 0.6,
      }));
    };
    seed();
    let seenReset = resetFlagRef.current;
    let lastNow = performance.now();

    const drawObstacle = (w: number, h: number, s: ObstacleShape, deg: number) => {
      const cx = w * 0.36;
      const cy = h * 0.5;
      ctx.save();
      ctx.translate(cx, cy);

      if (s === 'airfoil') {
        ctx.rotate((deg * Math.PI) / 180);
        const len = Math.min(132, w * 0.24);
        ctx.beginPath();
        ctx.moveTo(-len * 0.45, 0);
        ctx.bezierCurveTo(-len * 0.38, -22, len * 0.1, -18, len * 0.55, 0);
        ctx.bezierCurveTo(len * 0.1, 14, -len * 0.38, 16, -len * 0.45, 0);
        ctx.closePath();
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (s === 'cylinder') {
        const rad = Math.min(28, h * 0.12);
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = '#1E293B';
        ctx.fill();
        ctx.strokeStyle = '#32C766';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        const halfH = Math.min(34, h * 0.15);
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.fillRect(-7, -halfH, 14, halfH * 2);
        ctx.strokeRect(-7, -halfH, 14, halfH * 2);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = clampDtScale(now - lastNow);
      lastNow = now;

      if (resetFlagRef.current !== seenReset) {
        seenReset = resetFlagRef.current;
        seed();
      }

      const { w, h } = logicalSizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { shape: s, speed: spd, angle: deg, running: isRunning } = paramsRef.current;
      const cx = w * 0.36;
      const cy = h * 0.5;
      const flowBase = 1.4 + spd * 0.085;

      // Subtle dark fade for streamline trails
      ctx.fillStyle = 'rgba(4, 9, 6, 0.22)';
      ctx.fillRect(0, 0, w, h);

      // Background reference grid
      ctx.strokeStyle = 'rgba(50,199,102,0.05)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      const blend = 1 - Math.pow(0.75, dt);
      for (const p of particles) {
        const dx = p.x - cx;
        const dy = p.y - cy;
        const radius = s === 'cylinder' ? Math.min(34, h * 0.145) : Math.min(44, h * 0.19);
        const dist = Math.hypot(dx * (s === 'airfoil' ? 0.65 : 1), dy);

        let targetVx = flowBase;
        let targetVy = 0;

        if (dist < radius * 2.15 && dist > 1) {
          const strength = Math.pow(1 - dist / (radius * 2.15), 1.4);
          const deflectY = dy >= 0 ? 1 : -1;

          if (s === 'airfoil') {
            const aoa = (deg * Math.PI) / 180;
            const sideBoost = dy < 0 ? 1 + Math.max(0, aoa) * 1.4 : 1 - Math.max(0, aoa) * 0.45;
            targetVx = flowBase * (1 + strength * 0.55) * sideBoost;
            targetVy = deflectY * strength * flowBase * 0.85 + Math.sin(aoa) * (dx > 0 ? strength * 1.4 : -strength * 0.5);
          } else if (s === 'cylinder') {
            targetVx = flowBase * (1 + strength * 0.45);
            targetVy = deflectY * strength * flowBase * 1.15;
            if (dx > 0 && Math.abs(dy) < radius * 0.9) {
              targetVy += Math.sin(p.x * 0.09 + now * 0.008) * 1.4;
              targetVx *= 0.68;
            }
          } else {
            targetVx = dx > 0 && Math.abs(dy) < radius * 0.8 ? flowBase * 0.42 : flowBase * (1 + strength * 0.65);
            targetVy = deflectY * strength * flowBase * 1.65;
            if (dx > 8 && Math.abs(dy) < radius * 1.05) {
              targetVy += Math.sin(p.x * 0.08 + now * 0.01) * 2.1;
            }
          }
        }

        if (isRunning) {
          p.vx += (targetVx - p.vx) * blend;
          p.vy += (targetVy - p.vy) * blend;
          const prevX = p.x;
          const prevY = p.y;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          const relSpeed = Math.hypot(p.vx, p.vy) / Math.max(0.5, flowBase);
          const color =
            relSpeed > 1.28
              ? 'rgba(245, 158, 11, 0.88)'
              : relSpeed > 1.02
                ? 'rgba(50, 199, 102, 0.85)'
                : 'rgba(96, 165, 250, 0.72)';

          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          if (p.x > w + 10 || p.y < -12 || p.y > h + 12) {
            p.x = -Math.random() * 20;
            p.y = Math.random() * h;
            p.vx = flowBase;
            p.vy = 0;
          }
        }
      }

      drawObstacle(w, h, s, deg);

      // Interactive Flow Probe crosshair + local flow estimate
      if (probeRef.current.active) {
        const px = probeRef.current.rx * w;
        const py = probeRef.current.ry * h;
        const pdx = px - cx;
        const pdy = py - cy;
        const radius = s === 'cylinder' ? Math.min(34, h * 0.145) : Math.min(44, h * 0.19);
        const dist = Math.hypot(pdx * (s === 'airfoil' ? 0.65 : 1), pdy);
        let ratio = 1;
        let regime = 'Freestream';
        if (dist < radius * 2.15) {
          const strength = Math.pow(1 - dist / (radius * 2.15), 1.4);
          if (pdx > 6 && Math.abs(pdy) < radius * 0.95 && s !== 'airfoil') {
            ratio = Math.max(0.35, 0.72 - strength * 0.35);
            regime = 'Turbulent Wake';
          } else {
            ratio = 1 + strength * 0.55;
            regime = pdy < 0 ? 'Low-P Suction' : 'Deflected Flow';
          }
        }
        if (Math.floor(now / 140) !== Math.floor((now - 16) / 140)) {
          setProbeReadout({ speedRatio: `${ratio.toFixed(2)}x`, regime });
        }

        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.moveTo(px - 13, py);
        ctx.lineTo(px + 13, py);
        ctx.moveTo(px, py - 13);
        ctx.lineTo(px, py + 13);
        ctx.stroke();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(Math.min(w - 118, px + 12), Math.max(24, py - 20), 108, 18);
        ctx.fillStyle = '#fde68a';
        ctx.font = '10px "IBM Plex Mono", monospace';
        ctx.fillText(`|V| ${ratio.toFixed(2)}x · ${regime.split(' ')[0]}`, Math.min(w - 114, px + 16), Math.max(36, py - 7));
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    const moveProbe = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const rx = Math.max(0.06, Math.min(0.94, (clientX - rect.left) / Math.max(1, rect.width)));
      const ry = Math.max(0.12, Math.min(0.88, (clientY - rect.top) / Math.max(1, rect.height)));
      probeRef.current = { rx, ry, active: true };
    };
    let draggingProbe = false;
    const onPointerDown = (e: PointerEvent) => {
      draggingProbe = true;
      moveProbe(e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (draggingProbe) moveProbe(e.clientX, e.clientY);
    };
    const onPointerUp = () => {
      draggingProbe = false;
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const dynamicPressure = Math.round(0.5 * 1.225 * speed * speed);
  const reynolds = Math.round((speed * 0.25) / 0.000015);
  const { cl, cd } = calcWindCoefficients(shape, angle);
  const dragHint = shape === 'airfoil' ? 'Low Drag · Streamlined' : shape === 'cylinder' ? 'Moderate Wake' : 'High Drag · Turbulent';

  return (
    <div data-testid="wind-tunnel-stage" className="space-y-4">
      {/* Live Airflow Stage */}
      <div className="relative rounded-xl overflow-hidden bg-[#040906] border border-[#0F1714]/15 dark:border-[#32C766]/25">
        <canvas ref={canvasRef} className="w-full block touch-none cursor-crosshair" />
        <div className="absolute top-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-white/80 pointer-events-none">
          <span className="px-2 py-0.5 rounded bg-black/70">
            {running ? 'Running' : 'Paused'} · {dragHint}
          </span>
          <span className="px-2 py-0.5 rounded bg-black/70 tabular-nums">
            Probe <strong className="text-[#FDE68A]">{probeReadout.speedRatio}</strong> · {probeReadout.regime}
          </span>
        </div>
      </div>

      {/* Control & Reference Deck */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 flex flex-col gap-2">
          <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            Obstacle Shape
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#E3EBE6] dark:bg-[#112018] w-fit">
            {(
              [
                { id: 'airfoil', label: 'Airfoil' },
                { id: 'cylinder', label: 'Cylinder' },
                { id: 'plate', label: 'Flat Plate' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setShape(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors touch-manipulation ${
                  shape === opt.id
                    ? 'bg-white dark:bg-[#060B08] text-[#059669] dark:text-[#32C766] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F1714] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1 text-xs font-mono text-[#475569] dark:text-[#94A3B8]">
            <div className="flex justify-between tabular-nums">
              <span>Wind Speed</span>
              <strong className="text-[#059669] dark:text-[#32C766]">{speed} m/s</strong>
            </div>
            <input
              type="range"
              min={8}
              max={48}
              step={2}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full accent-[#059669] dark:accent-[#32C766]"
            />
          </label>

          <label className={`space-y-1 text-xs font-mono text-[#475569] dark:text-[#94A3B8] ${shape !== 'airfoil' ? 'opacity-45' : ''}`}>
            <div className="flex justify-between tabular-nums">
              <span>Angle of Attack</span>
              <strong className="text-[#2563EB] dark:text-[#60A5FA]">{angle}°</strong>
            </div>
            <input
              type="range"
              min={-12}
              max={18}
              step={1}
              disabled={shape !== 'airfoil'}
              value={angle}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-full accent-[#2563EB] dark:accent-[#60A5FA]"
            />
          </label>
        </div>
      </div>

      {/* Live Reference Readouts + Playback */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#0F1714]/10 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
          <span>
            q <strong className="text-[#0F1714] dark:text-white">{dynamicPressure} Pa</strong>
          </span>
          <span>
            Re <strong className="text-[#0F1714] dark:text-white">{(reynolds / 1000).toFixed(0)}k</strong>
          </span>
          <span>
            Cl <strong className="text-[#2563EB] dark:text-[#60A5FA]">{cl.toFixed(2)}</strong>
          </span>
          <span>
            Cd <strong className="text-[#059669] dark:text-[#32C766]">{cd.toFixed(2)}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] cursor-pointer touch-manipulation"
          >
            {running ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{running ? 'Pause' : 'Resume'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShape('airfoil');
              setSpeed(24);
              setAngle(6);
              setRunning(true);
              resetFlagRef.current += 1;
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#0F1714]/15 dark:border-white/15 text-[#0F1714] dark:text-[#EEF4F0] hover:border-[#059669] dark:hover:border-[#32C766] cursor-pointer touch-manipulation"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
