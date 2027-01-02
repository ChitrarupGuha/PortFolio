export interface AssemblyVoxel {
  /** Normalized target X within container [0..1] */
  tx: number;
  /** Normalized target Y within container [0..1] */
  ty: number;
  /** Dispersed scatter offset X in normalized container units */
  sx: number;
  /** Dispersed scatter offset Y in normalized container units */
  sy: number;
  /** Subtle swirl control offset perpendicular to trajectory */
  swirl: number;
  /** Tile size in CSS pixels */
  size: number;
  /** Delay window before snapping into target [0..0.38] */
  delay: number;
  /** Color swatch index */
  toneIndex: number;
  /** Base opacity multiplier */
  alpha: number;
  /** Optional depth multiplier for pseudo-3D drift */
  depth: number;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic field of square voxel particles anchored to the
 * blueprint layout zones of the Practice / Clinical Foundation section
 * (left editorial block + right 01–04 capability rows + lower proof grid).
 */
export function generateAssemblyVoxels(count = 680, seed = 202604): AssemblyVoxel[] {
  const rand = mulberry32(seed);
  const safeCount = Math.max(0, Math.floor(count));
  const voxels: AssemblyVoxel[] = [];

  for (let i = 0; i < safeCount; i++) {
    const zoneRoll = rand();
    let tx: number;
    let ty: number;

    if (zoneRoll < 0.36) {
      // Left editorial column (eyebrow, headline, bio, workspace frame)
      tx = 0.04 + rand() * 0.38;
      ty = 0.08 + rand() * 0.72;
    } else if (zoneRoll < 0.80) {
      // Right 01–04 numbered dual-track rows
      tx = 0.46 + rand() * 0.50;
      const row = Math.floor(rand() * 4);
      ty = 0.09 + row * 0.175 + rand() * 0.13;
    } else {
      // Perimeter wireframe accents framing the entire blueprint
      const edge = Math.floor(rand() * 4);
      if (edge === 0) {
        tx = 0.02 + rand() * 0.96;
        ty = 0.02 + rand() * 0.06;
      } else if (edge === 1) {
        tx = 0.02 + rand() * 0.96;
        ty = 0.88 + rand() * 0.1;
      } else if (edge === 2) {
        tx = 0.01 + rand() * 0.05;
        ty = 0.04 + rand() * 0.9;
      } else {
        tx = 0.94 + rand() * 0.05;
        ty = 0.04 + rand() * 0.9;
      }
    }

    // Explosive radial scatter mimicking the hero portrait voxel burst
    const angle = rand() * Math.PI * 2;
    const radialSpread = 0.18 + Math.pow(rand(), 0.78) * 0.62;
    const sx = Math.cos(angle) * radialSpread * 1.15;
    const sy = Math.sin(angle) * radialSpread * 0.88;

    voxels.push({
      tx,
      ty,
      sx,
      sy,
      swirl: (rand() - 0.5) * 0.18,
      size: 2.5 + Math.pow(rand(), 1.45) * 5.8,
      delay: Math.max(0, (tx * 0.35 + ty * 0.25) * 0.48 + rand() * 0.12),
      toneIndex: Math.floor(rand() * 7),
      alpha: 0.48 + rand() * 0.48,
      depth: 0.72 + rand() * 0.65,
    });
  }

  return voxels;
}

export function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  return 1 - Math.pow(1 - c, 5);
}

/**
 * Evaluates a single voxel's normalized position, visual size, and alpha
 * for overall assembly progress in [0..1] (0 = dispersed cloud, 1 = assembled).
 */
export function evaluateVoxelFrame(
  voxel: AssemblyVoxel,
  progress: number
): {
  x: number;
  y: number;
  scale: number;
  alpha: number;
} {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const localSpan = Math.max(0.22, 1 - voxel.delay);
  const localT = Math.max(0, Math.min(1, (p - voxel.delay) / localSpan));
  const eased = easeOutQuint(localT);
  const inv = 1 - eased;

  // Swirl perpendicular to travel direction during mid-flight convergence
  const arc = Math.sin(localT * Math.PI) * voxel.swirl;
  const x = voxel.tx + voxel.sx * inv + arc * 0.6;
  const y = voxel.ty + voxel.sy * inv - arc;

  // Fade in cleanly while airborne, then dissolve smoothly once locked onto target
  const enterAlpha = 0.28 + 0.72 * Math.min(1, p * 2.2);
  const lockFade = p >= 0.999 ? 0 : p > 0.8 ? Math.max(0, 1 - (p - 0.8) / 0.2) : 1;
  const scale = (0.72 + 0.55 * inv * voxel.depth) * (0.65 + 0.35 * lockFade);

  return {
    x,
    y,
    scale,
    alpha: voxel.alpha * enterAlpha * lockFade,
  };
}

/**
 * Maps an element's viewport bounding rect to reversible assembly progress [0..1]:
 * - Above viewport (scrolling up away from section): scrambles toward 0
 * - Entering from bottom: smoothly builds 0 -> 1
 * - Centered reading zone: locked cleanly at 1
 * - Scrolling past downward: disintegrates smoothly 1 -> 0
 * - Scrolling back up into view: recreates smoothly 0 -> 1
 */
export function computeScrollAssemblyProgress(
  rectTop: number,
  rectBottom: number,
  viewportHeight: number
): number {
  const vh = Math.max(1, Number.isFinite(viewportHeight) ? viewportHeight : 900);
  if (!Number.isFinite(rectTop) || !Number.isFinite(rectBottom)) return 1;

  // Entering from below (rectTop moves from 98% of vh up to 34% of vh)
  const enterStart = vh * 0.98;
  const enterEnd = vh * 0.34;
  const enterProgress =
    rectTop >= enterStart
      ? 0
      : rectTop <= enterEnd
        ? 1
        : (enterStart - rectTop) / Math.max(1, enterStart - enterEnd);

  // Exiting past the top (rectBottom moves from 58% of vh down to 8% of vh)
  const exitStart = vh * 0.58;
  const exitEnd = vh * 0.08;
  const exitProgress =
    rectBottom >= exitStart
      ? 1
      : rectBottom <= exitEnd
        ? 0
        : (rectBottom - exitEnd) / Math.max(1, exitStart - exitEnd);

  return Math.max(0, Math.min(1, Math.min(enterProgress, exitProgress)));
}

export interface CountableMetric {
  value: string;
  target: number;
  decimals: number;
  suffix: string;
  onlySuffixAtEnd?: boolean;
}

/**
 * Formats a metric during count-up animation progress in [0..1],
 * growing from 1 step-by-step up to its exact target string (e.g. "1" -> "2" -> ... -> "10+").
 */
export function formatMetricStep(metric: CountableMetric, progress: number): string {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  if (p >= 0.999) {
    return metric.value;
  }

  // Smooth easeOutCubic progression starting visibly from 1
  const eased = 1 - Math.pow(1 - p, 3);
  if (metric.decimals > 0) {
    const val = Math.min(metric.target, 1 + (metric.target - 1) * eased);
    return `${val.toFixed(metric.decimals)}${metric.suffix}`;
  }

  const raw = 1 + (metric.target - 1) * eased;
  const intVal = Math.max(1, Math.min(metric.target, Math.floor(raw)));
  const suffix = metric.onlySuffixAtEnd ? '' : metric.suffix;
  return `${intVal}${suffix}`;
}

export type CapabilityPart = 'index' | 'title' | 'description' | 'divider';

export interface PartTransformState {
  tx: number;
  ty: number;
  rotateDeg: number;
  scale: number;
  opacity: number;
  settled: boolean;
}

/**
 * Computes distinct fly-in vectors for each sub-element of rows 01–04 so the
 * index, title, description, and hairline divider fly in from opposite axes
 * and construct themselves directly into their resting slot.
 */
export function getCapabilityPartTransform(
  progress: number,
  rowIndex: number,
  part: CapabilityPart
): PartTransformState {
  const safeRow = Math.max(0, Math.min(6, Math.floor(rowIndex)));
  const partDelay =
    part === 'index' ? 0 : part === 'title' ? 0.045 : part === 'description' ? 0.09 : 0.02;
  const start = Math.min(0.62, 0.08 + safeRow * 0.09 + partDelay);
  const end = Math.min(1, start + 0.36);

  const raw = (progress - start) / Math.max(0.01, end - start);
  const clamped = Math.max(0, Math.min(1, Number.isFinite(raw) ? raw : 0));
  const eased = easeOutQuint(clamped);
  const inv = 1 - eased;

  if (inv <= 0.001) {
    return { tx: 0, ty: 0, rotateDeg: 0, scale: 1, opacity: 1, settled: true };
  }

  const sign = safeRow % 2 === 0 ? 1 : -1;

  if (part === 'divider') {
    return {
      tx: 0,
      ty: 0,
      rotateDeg: 0,
      scale: Math.max(0.02, eased),
      opacity: 0.15 + 0.85 * eased,
      settled: false,
    };
  }

  if (part === 'index') {
    return {
      tx: -52 * inv,
      ty: sign * 18 * inv,
      rotateDeg: -sign * 6 * inv,
      scale: 0.86 + 0.14 * eased,
      opacity: 0.04 + 0.96 * eased,
      settled: false,
    };
  }

  if (part === 'title') {
    return {
      tx: sign * 28 * inv,
      ty: -sign * 34 * inv,
      rotateDeg: sign * 2.5 * inv,
      scale: 0.9 + 0.1 * eased,
      opacity: 0.04 + 0.96 * eased,
      settled: false,
    };
  }

  // description flies in from right with counter-tilt
  return {
    tx: (66 + safeRow * 8) * inv,
    ty: -sign * 22 * inv,
    rotateDeg: -sign * 2 * inv,
    scale: 0.92 + 0.08 * eased,
    opacity: 0.04 + 0.96 * eased,
    settled: false,
  };
}


