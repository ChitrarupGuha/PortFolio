export interface CloudNode {
  id: number;
  /** Initial sculpted silhouette coordinates (-1..1 normalized) */
  restX: number;
  restY: number;
  restZ: number;
  /** Expanded Z-corridor tunnel coordinates */
  tunnelX: number;
  tunnelY: number;
  tunnelZ: number;
  size: number;
  hueIndex: number;
  isCardTile: boolean;
  /** Aspect ratio for miniature project tile */
  aspect: number;
  /** Optional exact RGB color sampled from a user portrait photo */
  customColor?: string;
  /** Optional shaded 3D cube side-face color for volumetric bevel depth */
  sideColor?: string;
  /** True for structural back/side/core voxels that fade cleanly when scrolling into tunnel */
  isVolumeFill?: boolean;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  scale: number;
  depth: number;
  alpha: number;
  visible: boolean;
}

export interface TunnelCardTransform {
  xPx: number;
  yPx: number;
  scale: number;
  opacity: number;
  zIndex: number;
  visible: boolean;
}

export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates deterministic 3D small-box portrait relief nodes.
 * At rest (scrollProgress = 0), nodes form a structured human head & shoulders
 * bust carved out of small 3D square boxes with cranial curve, brow ridge,
 * orbital eye sockets, nose bridge, jawline, neck, and shoulders.
 * During scroll (scrollProgress -> 1), boxes expand radially into a deep Z-tunnel.
 */
export function generateSpatialNodes(count = 960, seed = 27807157): CloudNode[] {
  const rng = createSeededRng(seed);
  const nodes: CloudNode[] = [];

  // Pre-build a structured facial/bust voxel lattice first, padded or trimmed to `count`
  const headGrid: Array<{
    rx: number;
    ry: number;
    rz: number;
    hueIndex: number;
    size: number;
  }> = [];

  // 1) Head & Facial Relief Matrix (rows/cols inside cranium/jawline silhouette)
  const cols = 30;
  const rows = 32;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c / (cols - 1)) * 2 - 1; // -1..1
      const v = (r / (rows - 1)) * 2 - 1; // -1..1

      // Natural head + jaw silhouette (wider cranium above, tapered chin below)
      const headWidthAtY = v < 0.15 ? 0.62 : Math.max(0.2, 0.62 - (v - 0.15) * 0.48);
      const nx = u / headWidthAtY;
      const ny = v / 0.88;
      const ellipse = nx * nx + ny * ny;

      if (ellipse <= 1.0) {
        // Subtle 3D cranial curvature + facial feature relief (brow, nose bridge, cheekbones)
        const baseDome = Math.sqrt(Math.max(0, 1 - ellipse * 0.82)) * 0.24;
        const eyeDistL = Math.hypot((u + 0.2) * 1.4, (v + 0.08) * 2.1);
        const eyeDistR = Math.hypot((u - 0.2) * 1.4, (v + 0.08) * 2.1);
        const eyeSocket =
          (eyeDistL < 0.24 ? -0.055 * (1 - eyeDistL / 0.24) : 0) +
          (eyeDistR < 0.24 ? -0.055 * (1 - eyeDistR / 0.24) : 0);
        const noseBridge =
          Math.abs(u) < 0.11 && v > -0.14 && v < 0.34
            ? 0.085 * (1 - Math.abs(u) / 0.11) * (1 - Math.abs(v - 0.12) / 0.32)
            : 0;
        const browRidge =
          Math.abs(u) < 0.44 && Math.abs(v + 0.22) < 0.12
            ? 0.035 * (1 - Math.abs(v + 0.22) / 0.12)
            : 0;
        const mouthLine =
          Math.abs(u) < 0.2 && Math.abs(v - 0.44) < 0.06
            ? -0.03 * (1 - Math.abs(v - 0.44) / 0.06)
            : 0;

        // Hairline / dark shadow tonal index vs bright highlights
        let hueIndex = 0;
        if (v < -0.46) hueIndex = 3;
        else if (eyeDistL < 0.17 || eyeDistR < 0.17) hueIndex = 1;
        else if (Math.abs(mouthLine) > 0.01) hueIndex = 4;
        else if (noseBridge > 0.045 || browRidge > 0.02) hueIndex = 0;
        else hueIndex = ellipse > 0.68 ? 2 : 0;

        headGrid.push({
          rx: u * 0.36 + (rng() - 0.5) * 0.008,
          ry: v * 0.34 - 0.2 + (rng() - 0.5) * 0.008,
          rz: baseDome + eyeSocket + noseBridge + browRidge + mouthLine,
          hueIndex,
          size: 4.3 + rng() * 1.6,
        });
      }
    }
  }

  // 2) Neck & Shoulders small-box structure
  for (let r = 0; r < 14; r++) {
    const ty = r / 13; // 0..1 downward
    const rowWidth = ty < 0.35 ? 0.16 : 0.16 + (ty - 0.35) * 0.52;
    const colsInRow = Math.round(12 + ty * 20);
    for (let c = 0; c < colsInRow; c++) {
      const u = (c / Math.max(1, colsInRow - 1)) * 2 - 1;
      headGrid.push({
        rx: u * rowWidth,
        ry: 0.13 + ty * 0.36,
        rz: Math.cos(u * 1.1) * 0.12 - ty * 0.04,
        hueIndex: (r + c) % 3 === 0 ? 5 : 2,
        size: 4.6 + rng() * 1.8,
      });
    }
  }

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count);
    const src = headGrid[i % headGrid.length];
    const isHalo = i >= headGrid.length;

    const restX = isHalo
      ? Math.cos(t * Math.PI * 14) * (0.48 + rng() * 0.52)
      : src.rx;
    const restY = isHalo ? (rng() - 0.5) * 1.15 : src.ry;
    const restZ = isHalo
      ? Math.sin(t * Math.PI * 14) * (0.35 + rng() * 0.45)
      : src.rz;

    const tunnelAngle = t * Math.PI * 18 + rng() * 0.5;
    const tunnelRadius = 0.42 + rng() * 1.35;

    nodes.push({
      id: i,
      restX,
      restY,
      restZ,
      tunnelX: Math.cos(tunnelAngle) * tunnelRadius,
      tunnelY: Math.sin(tunnelAngle) * tunnelRadius * 0.76,
      tunnelZ: 0.15 + t * 4.4 + rng() * 0.35,
      size: isHalo ? 2.4 + rng() * 2.2 : src.size,
      hueIndex: isHalo ? Math.floor(rng() * 6) : src.hueIndex,
      isCardTile: true,
      aspect: 1,
    });
  }

  return nodes;
}

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Interpolates a CloudNode position between sculpted silhouette and Z-tunnel,
 * rotates around the object's local origin BEFORE translating along Z in front
 * of the camera, and projects to 2D viewport pixels.
 */
export function projectCloudNode(
  node: CloudNode,
  scrollProgress: number,
  yawRad: number,
  pitchRad: number,
  viewportWidth: number,
  viewportHeight: number,
  timeDrift = 0
): ProjectedPoint {
  const morph = easeOutCubic(Math.min(1, scrollProgress * 2.2));
  const flyDepth = scrollProgress * 4.1;

  // Rotate sculpted rest silhouette around its own local center (0,0,0)
  const localYaw = yawRad + timeDrift * (1 - morph * 0.75);
  const cosY = Math.cos(localYaw);
  const sinY = Math.sin(localYaw);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  const rRestX = node.restX * cosY - node.restZ * sinY;
  const rRestZ = node.restX * sinY + node.restZ * cosY;
  const rRestY = node.restY * cosP - rRestZ * sinP * 0.25;

  // Subtle parallax offset on tunnel coordinates
  const tX = node.tunnelX - yawRad * 0.55;
  const tY = node.tunnelY - pitchRad * 0.4;

  // Wrap z smoothly when flying through so tiles stream continuously
  let tZ = node.tunnelZ + 0.65 - flyDepth;
  if (scrollProgress > 0.02) {
    const span = 4.6;
    tZ = ((((tZ - 0.15) % span) + span) % span) + 0.15;
  }

  const rx = lerp(rRestX, tX, morph);
  const ry = lerp(rRestY, tY, morph);
  const finalZ = Math.max(0.15, lerp(rRestZ + 1.85, tZ, morph));

  const isPhone = viewportWidth < 640;
  const focal = Math.min(viewportWidth, viewportHeight) * (isPhone ? 0.72 : 0.82);
  const scale = (focal / (finalZ * 310)) * (isPhone ? 0.82 : 1);

  const cx = viewportWidth * 0.5;
  const cy = viewportHeight * (isPhone ? 0.37 : 0.4);

  const x = cx + rx * focal * (1 / finalZ);
  const y = cy + ry * focal * (1 / finalZ);

  const nearFade = clamp01((finalZ - 0.18) / 0.45);
  const farFade = clamp01(1 - (finalZ - 3.2) / 1.4);
  const alpha = nearFade * farFade;

  const visible =
    alpha > 0.02 &&
    x > -120 &&
    x < viewportWidth + 120 &&
    y > -120 &&
    y < viewportHeight + 120;

  return {
    x,
    y,
    scale,
    depth: finalZ,
    alpha,
    visible,
  };
}

/**
 * Computes 3D fly-through placement for interactive exhibition project cards
 * anchored along the scroll timeline (0..1). Hidden at rest (scrollProgress < 0.08)
 * so the Hero first-paint remains uncluttered.
 */
export function computeTunnelCardTransform(
  tunnelDepth: number,
  tunnelLane: number,
  tunnelElevation: number,
  scrollProgress: number,
  viewportWidth: number,
  viewportHeight: number
): TunnelCardTransform {
  if (scrollProgress < 0.08) {
    return {
      xPx: 0,
      yPx: 0,
      scale: 0.4,
      opacity: 0,
      zIndex: 0,
      visible: false,
    };
  }

  const delta = tunnelDepth - scrollProgress;

  if (delta < -0.13 || delta > 0.28) {
    return {
      xPx: 0,
      yPx: 0,
      scale: 0.4,
      opacity: 0,
      zIndex: 0,
      visible: false,
    };
  }

  const focalPlane = 0.05;
  const dist = delta - focalPlane;

  const scale = clamp01(1.06 - dist * 2.2) * 0.8 + 0.28;

  const spreadX = Math.min(viewportWidth * 0.26, 340);
  const spreadY = Math.min(viewportHeight * 0.16, 120);

  const radialBoost = 1 + Math.max(0, 0.15 - delta) * 2.1;
  const xPx = tunnelLane * spreadX * radialBoost;
  const yPx = tunnelElevation * spreadY * radialBoost;

  const entryRamp = clamp01((scrollProgress - 0.08) / 0.045);
  const fadeIn = clamp01((0.28 - delta) / 0.11);
  const fadeOut = clamp01((delta + 0.13) / 0.11);
  const opacity = Math.min(entryRamp, fadeIn, fadeOut);

  const zIndex = Math.round((1 - Math.abs(dist)) * 30) + 10;

  return {
    xPx,
    yPx,
    scale,
    opacity,
    zIndex,
    visible: opacity > 0.04,
  };
}
