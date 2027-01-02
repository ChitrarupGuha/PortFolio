export interface GridDir {
  dx: number;
  dy: number;
}

export type CardinalDir = 'U' | 'D' | 'L' | 'R';

/**
 * Normalizes elapsed milliseconds between animation frames to a 60 Hz step factor.
 * Keeps game physics consistent across 60 Hz desktops and 120 Hz mobile displays.
 */
export function clampDtScale(dtMs: number): number {
  if (!Number.isFinite(dtMs) || dtMs <= 0) return 1;
  const raw = dtMs / (1000 / 60);
  return Math.max(0.25, Math.min(2.2, raw));
}

/**
 * Draws a rounded rectangle path compatible with all mobile & legacy Canvas 2D contexts.
 */
export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Enqueues up to 2 valid 90-degree directional turns for grid Snake games,
 * preventing rapid multi-key 180-degree self-collisions within a single tick.
 */
export function enqueueSnakeDir(
  queue: GridDir[],
  currentDir: GridDir,
  nextDir: GridDir
): GridDir[] {
  if (nextDir.dx === 0 && nextDir.dy === 0) return queue;
  if (queue.length >= 2) return queue;
  const reference = queue.length > 0 ? queue[queue.length - 1] : currentDir;
  // Ignore same direction or direct 180-degree reversal
  if (
    (nextDir.dx === reference.dx && nextDir.dy === reference.dy) ||
    (nextDir.dx === -reference.dx && nextDir.dy === -reference.dy)
  ) {
    return queue;
  }
  return [...queue, nextDir];
}

/**
 * Converts a touch swipe delta in pixels into a cardinal direction if it exceeds threshold.
 */
export function swipeToDirection(
  dx: number,
  dy: number,
  threshold = 22
): CardinalDir | null {
  if (Math.hypot(dx, dy) < threshold) return null;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'R' : 'L';
  }
  return dy > 0 ? 'D' : 'U';
}

export interface GridPoint {
  x: number;
  y: number;
}

/**
 * Checks whether moving a Snake head to (nx, ny) collides with its own body.
 * When `willGrow` is false, the current tail segment vacates on this tick, so entering it is legal.
 */
export function checkSnakeSelfCollision(
  snake: ReadonlyArray<GridPoint>,
  nx: number,
  ny: number,
  willGrow: boolean
): boolean {
  const limit = willGrow ? snake.length : Math.max(0, snake.length - 1);
  for (let i = 0; i < limit; i++) {
    if (snake[i].x === nx && snake[i].y === ny) return true;
  }
  return false;
}

/**
 * Calculates Memory Match pair score with a streak combo bonus.
 */
export function calcMemoryMatchScore(streak: number): number {
  const safeStreak = Math.max(1, Math.floor(streak));
  return 100 + (safeStreak - 1) * 50;
}

/**
 * Approximates aerodynamic Lift (Cl) and Drag (Cd) coefficients for Wind Tunnel test bodies.
 */
export function calcWindCoefficients(
  shape: 'airfoil' | 'cylinder' | 'plate',
  angleDeg: number
): { cl: number; cd: number } {
  if (shape === 'cylinder') {
    return { cl: 0, cd: 1.12 };
  }
  if (shape === 'plate') {
    return { cl: 0, cd: 1.98 };
  }
  const rad = (angleDeg * Math.PI) / 180;
  const sinA = Math.sin(rad);
  // Thin-airfoil lift curve tapering past ~15 deg stall
  const rawCl = Math.sin(2 * rad) * 1.15;
  const stallFactor = Math.abs(angleDeg) > 14 ? 0.72 : 1;
  const cl = Number((rawCl * stallFactor).toFixed(2));
  const cd = Number((0.04 + 0.48 * sinA * sinA).toFixed(2));
  return { cl, cd };
}

