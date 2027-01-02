import { useEffect, useMemo, useRef } from 'react';
import {
  evaluateVoxelFrame,
  generateAssemblyVoxels,
} from '../utils/assemblyField';

interface VoxelSectionAssemblerProps {
  /** Normalized build progress in [0..1]; 0 = dispersed cloud, 1 = assembled */
  progress: number;
  theme: 'dark' | 'light';
  /** Active while animation is running or mid-build */
  active: boolean;
}

const DARK_SWATCHES = [
  'rgba(244, 244, 246, 0.92)',
  'rgba(147, 197, 253, 0.9)',
  'rgba(96, 165, 250, 0.92)',
  'rgba(59, 130, 246, 0.88)',
  'rgba(148, 163, 184, 0.78)',
  'rgba(71, 85, 105, 0.72)',
  'rgba(194, 136, 96, 0.82)',
];

const LIGHT_SWATCHES = [
  'rgba(12, 13, 16, 0.82)',
  'rgba(37, 99, 235, 0.86)',
  'rgba(59, 130, 246, 0.8)',
  'rgba(30, 41, 59, 0.76)',
  'rgba(100, 116, 139, 0.68)',
  'rgba(148, 163, 184, 0.56)',
  'rgba(180, 118, 78, 0.74)',
];

/**
 * Renders the futuristic voxel/particle assembly cloud, holographic blueprint
 * wireframe, corner targeting brackets, and horizontal construction scanline
 * over the Practice section while it builds itself into view.
 */
export default function VoxelSectionAssembler({
  progress,
  theme,
  active,
}: VoxelSectionAssemblerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const voxels = useMemo(() => generateAssemblyVoxels(720, 202604), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!active && progress >= 0.999) {
      return;
    }

    const p = Math.max(0, Math.min(1, progress));
    const isDark = theme === 'dark';
    const swatches = isDark ? DARK_SWATCHES : LIGHT_SWATCHES;
    const accentRgb = isDark ? '96, 165, 250' : '37, 99, 235';
    const gridFade = Math.sin(p * Math.PI);

    // Subtle futuristic blueprint grid & target column outlines while assembling
    if (gridFade > 0.02) {
      ctx.save();
      const padX = Math.min(28, width * 0.03);
      const padY = 18;
      const innerW = width - padX * 2;
      const innerH = height - padY * 2;

      ctx.strokeStyle = `rgba(${accentRgb}, ${(gridFade * (isDark ? 0.14 : 0.11)).toFixed(3)})`;
      ctx.lineWidth = 1;
      const step = width < 640 ? 48 : 68;
      for (let gx = padX; gx <= width - padX; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, padY);
        ctx.lineTo(gx, height - padY);
        ctx.stroke();
      }
      for (let gy = padY; gy <= height - padY; gy += step) {
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(width - padX, gy);
        ctx.stroke();
      }

      // Corner targeting brackets
      const bracketLen = width < 640 ? 18 : 28;
      ctx.strokeStyle = `rgba(${accentRgb}, ${(gridFade * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      const corners: Array<[number, number, number, number]> = [
        [padX, padY, 1, 1],
        [width - padX, padY, -1, 1],
        [padX, height - padY, 1, -1],
        [width - padX, height - padY, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * bracketLen);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * bracketLen, cy);
        ctx.stroke();
      }

      // Precision wireframe guide boxes matching the two-column structure on desktop
      if (width >= 1024) {
        const leftW = innerW * 0.39;
        const rightX = padX + leftW + innerW * 0.05;
        const rightW = innerW - leftW - innerW * 0.05;
        ctx.setLineDash([6, 8]);
        ctx.strokeStyle = `rgba(${accentRgb}, ${(gridFade * 0.28).toFixed(3)})`;
        ctx.strokeRect(padX + 6, padY + 12, leftW - 12, innerH * 0.78);
        for (let row = 0; row < 4; row++) {
          const ry = padY + 22 + row * ((innerH * 0.72) / 4);
          ctx.strokeRect(rightX, ry, rightW - 6, (innerH * 0.72) / 4 - 14);
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // Horizontal holographic laser scanline sweeping down during construction
    if (p > 0.03 && p < 0.96) {
      const scanY = height * (0.04 + p * 0.92);
      const beamAlpha = Math.sin(p * Math.PI) * (isDark ? 0.85 : 0.65);
      const beamGrad = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 26);
      beamGrad.addColorStop(0, `rgba(${accentRgb}, 0)`);
      beamGrad.addColorStop(0.5, `rgba(${accentRgb}, ${(beamAlpha * 0.2).toFixed(3)})`);
      beamGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = beamGrad;
      ctx.fillRect(0, scanY - 26, width, 52);

      const lineGrad = ctx.createLinearGradient(0, scanY, width, scanY);
      lineGrad.addColorStop(0, `rgba(${accentRgb}, 0)`);
      lineGrad.addColorStop(0.18, `rgba(${accentRgb}, ${(beamAlpha * 0.75).toFixed(3)})`);
      lineGrad.addColorStop(0.5, `rgba(${isDark ? '224, 242, 254' : '37, 99, 235'}, ${beamAlpha.toFixed(3)})`);
      lineGrad.addColorStop(0.82, `rgba(${accentRgb}, ${(beamAlpha * 0.75).toFixed(3)})`);
      lineGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(width, scanY);
      ctx.stroke();
    }

    // Crisp square voxel shards swirling inward like the hero portrait particle burst
    const count = width < 640 ? Math.min(voxels.length, 440) : voxels.length;
    for (let i = 0; i < count; i++) {
      const voxel = voxels[i];
      const frame = evaluateVoxelFrame(voxel, p);
      if (frame.alpha <= 0.02) continue;

      const px = frame.x * width;
      const py = frame.y * height;
      const s = Math.max(1.5, voxel.size * frame.scale * (width < 640 ? 0.8 : 1));
      const rx = Math.round(px - s * 0.5);
      const ry = Math.round(py - s * 0.5);

      ctx.globalAlpha = frame.alpha;
      if (i % 9 === 0 && p < 0.78) {
        // Subtle isometric shadow shard for extra 3D depth
        ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(15, 23, 42, 0.16)';
        ctx.fillRect(rx + 2, ry + 2, Math.round(s), Math.round(s));
      }
      ctx.fillStyle = swatches[voxel.toneIndex % swatches.length];
      ctx.fillRect(rx, ry, Math.round(s), Math.round(s));
    }
    ctx.globalAlpha = 1;
  }, [active, progress, theme, voxels]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="practice-voxel-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-2 -inset-y-4 w-[calc(100%+1rem)] h-[calc(100%+2rem)] z-20"
    />
  );
}
