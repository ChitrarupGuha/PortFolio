import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePixelGridToNodes } from './portraitSampler';

function getFrontMostNodes(nodes: ReturnType<typeof samplePixelGridToNodes>) {
  const byCell = new Map<string, (typeof nodes)[number]>();
  for (const n of nodes) {
    const key = `${n.restX.toFixed(4)}:${n.restY.toFixed(4)}`;
    const prev = byCell.get(key);
    if (!prev || n.restZ < prev.restZ) {
      byCell.set(key, n);
    }
  }
  return Array.from(byCell.values());
}

test('samplePixelGridToNodes reconstructs foreground shape as exact colored boxes and strips uniform backdrop', () => {
  const cols = 10;
  const rows = 10;
  const pixels = new Uint8ClampedArray(cols * rows * 4);

  // Fill white background
  for (let i = 0; i < cols * rows; i++) {
    pixels[i * 4] = 245;
    pixels[i * 4 + 1] = 245;
    pixels[i * 4 + 2] = 245;
    pixels[i * 4 + 3] = 255;
  }

  // Paint a dark circular face core in the center (rows 2..7, cols 3..6)
  for (let r = 2; r <= 7; r++) {
    for (let c = 3; c <= 6; c++) {
      const idx = (r * cols + c) * 4;
      pixels[idx] = 48;
      pixels[idx + 1] = 36;
      pixels[idx + 2] = 30;
      pixels[idx + 3] = 255;
    }
  }

  const nodes = samplePixelGridToNodes(pixels, {
    cols,
    rows,
    aspectRatio: 1,
    stripCornerBackground: true,
  });

  // Front-most facial surface should preserve all 24 foreground cells and bridge continuously to back
  const frontSurface = getFrontMostNodes(nodes);
  const backNodes = nodes.filter((n) => n.restZ > 0);
  assert.equal(frontSurface.length, 24);
  assert.ok(frontSurface.every((n) => n.restZ < 0));
  assert.ok(backNodes.length >= frontSurface.length);
  assert.ok(nodes.some((n) => n.restZ < -0.15) && nodes.some((n) => n.restZ > 0.15));
  assert.ok(nodes.every((n) => n.isCardTile === true && n.aspect === 1 && Boolean(n.sideColor)));
  assert.ok(frontSurface.some((n) => n.customColor === 'rgba(48, 36, 30, 1.00)'));
});

test('samplePixelGridToNodes preserves enclosed white highlights (teeth/eyes) inside face boundary', () => {
  const cols = 11;
  const rows = 11;
  const pixels = new Uint8ClampedArray(cols * rows * 4);

  // Fill outer white backdrop
  for (let i = 0; i < cols * rows; i++) {
    pixels[i * 4] = 255;
    pixels[i * 4 + 1] = 255;
    pixels[i * 4 + 2] = 255;
    pixels[i * 4 + 3] = 255;
  }

  // Paint skin ring rows 2..8, cols 2..8
  for (let r = 2; r <= 8; r++) {
    for (let c = 2; c <= 8; c++) {
      const idx = (r * cols + c) * 4;
      pixels[idx] = 160;
      pixels[idx + 1] = 105;
      pixels[idx + 2] = 80;
      pixels[idx + 3] = 255;
    }
  }

  // Paint enclosed white smile teeth inside the skin boundary (row 6, cols 4..6)
  for (let c = 4; c <= 6; c++) {
    const idx = (6 * cols + c) * 4;
    pixels[idx] = 252;
    pixels[idx + 1] = 252;
    pixels[idx + 2] = 252;
    pixels[idx + 3] = 255;
  }

  const nodes = samplePixelGridToNodes(pixels, {
    cols,
    rows,
    aspectRatio: 1,
    stripCornerBackground: true,
  });

  // All 7x7 = 49 front face cells should survive including the 3 white teeth boxes inside
  const frontSurface = getFrontMostNodes(nodes);
  assert.equal(frontSurface.length, 49);
  assert.equal(
    frontSurface.filter((n) => n.customColor === 'rgba(252, 252, 252, 1.00)').length,
    3
  );
});

test('samplePixelGridToNodes strips top white backdrop even when bottom corners are colored shirt shoulders', () => {
  const cols = 10;
  const rows = 10;
  const pixels = new Uint8ClampedArray(cols * rows * 4);

  // Fill white backdrop rows 0..7, light blue shirt rows 8..9
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      if (r >= 8) {
        pixels[idx] = 135;
        pixels[idx + 1] = 190;
        pixels[idx + 2] = 248;
        pixels[idx + 3] = 255;
      } else {
        pixels[idx] = 255;
        pixels[idx + 1] = 255;
        pixels[idx + 2] = 255;
        pixels[idx + 3] = 255;
      }
    }
  }

  // Paint head core rows 2..7, cols 3..6
  for (let r = 2; r <= 7; r++) {
    for (let c = 3; c <= 6; c++) {
      const idx = (r * cols + c) * 4;
      pixels[idx] = 160;
      pixels[idx + 1] = 110;
      pixels[idx + 2] = 85;
      pixels[idx + 3] = 255;
    }
  }

  const nodes = samplePixelGridToNodes(pixels, {
    cols,
    rows,
    aspectRatio: 1,
    stripCornerBackground: true,
  });

  // 20 shirt cells + 24 head cells = 44 front surface cells; all 56 outer white pixels stripped cleanly
  const frontSurface = getFrontMostNodes(nodes);
  assert.equal(frontSurface.length, 44);
  assert.ok(!nodes.some((n) => n.customColor === 'rgba(255, 255, 255, 1.00)'));
});

test('samplePixelGridToNodes seals side walls tightly along Z and rounds crown depth at top', () => {
  const cols = 28;
  const rows = 28;
  const pixels = new Uint8ClampedArray(cols * rows * 4);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      const inCircle = Math.hypot(c - 13.5, r - 13.5) <= 10;
      if (inCircle) {
        pixels[idx] = 175;
        pixels[idx + 1] = 120;
        pixels[idx + 2] = 95;
      } else {
        pixels[idx] = 250;
        pixels[idx + 1] = 250;
        pixels[idx + 2] = 250;
      }
      pixels[idx + 3] = 255;
    }
  }

  const nodes = samplePixelGridToNodes(pixels, {
    cols,
    rows,
    aspectRatio: 1,
    stripCornerBackground: true,
  });

  // Check Z-continuity on center column at bottom boundary row (no large gaps across Z)
  const ys = Array.from(new Set(nodes.map((n) => n.restY))).sort((a, b) => a - b);
  const topY = ys[0];
  const midY = ys[Math.floor(ys.length / 2)];
  const botY = ys[ys.length - 1];

  const topMaxAbsZ = Math.max(...nodes.filter((n) => n.restY === topY).map((n) => Math.abs(n.restZ)));
  const midMaxAbsZ = Math.max(...nodes.filter((n) => n.restY === midY).map((n) => Math.abs(n.restZ)));
  assert.ok(topMaxAbsZ < midMaxAbsZ * 0.75);

  const botCenterZs = nodes
    .filter((n) => n.restY === botY && Math.abs(n.restX) < 0.04)
    .map((n) => n.restZ)
    .sort((a, b) => a - b);
  assert.ok(botCenterZs.length >= 4);
  for (let i = 1; i < botCenterZs.length; i++) {
    assert.ok(botCenterZs[i] - botCenterZs[i - 1] < 0.035);
  }
});

test('samplePixelGridToNodes wearSuit tailors outer shirt into dark charcoal suit & lapels while preserving face & throat skin', () => {
  const cols = 32;
  const rows = 32;
  const pixels = new Uint8ClampedArray(cols * rows * 4);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      pixels[idx] = 255;
      pixels[idx + 1] = 255;
      pixels[idx + 2] = 255;
      pixels[idx + 3] = 255;

      // Head region (rows 2..22, cols 8..23)
      if (r >= 2 && r <= 22 && c >= 8 && c <= 23) {
        pixels[idx] = 188;
        pixels[idx + 1] = 128;
        pixels[idx + 2] = 96;
      }
      // Torso shoulders (rows 23..31, full width)
      if (r >= 23) {
        if (Math.abs(c - 15.5) <= 2.5 && r <= 26) {
          // Warm throat skin V inside collar
          pixels[idx] = 182;
          pixels[idx + 1] = 122;
          pixels[idx + 2] = 90;
        } else if (Math.abs(c - 15.5) <= 2.0 && r >= 27) {
          // Navy tie knot at bottom center
          pixels[idx] = 18;
          pixels[idx + 1] = 42;
          pixels[idx + 2] = 92;
        } else {
          // Light blue dress shirt outer shoulders
          pixels[idx] = 140;
          pixels[idx + 1] = 192;
          pixels[idx + 2] = 248;
        }
      }
    }
  }

  const nodes = samplePixelGridToNodes(pixels, {
    cols,
    rows,
    aspectRatio: 1,
    stripCornerBackground: true,
    wearSuit: true,
  });

  const frontSurface = getFrontMostNodes(nodes);
  const faceSample = frontSurface.find((n) => n.restY < -0.1);
  assert.ok(faceSample && faceSample.customColor === 'rgba(188, 128, 96, 1.00)');

  // Throat skin inside collar V at r=24 (restY ~ 0.23) stays exact warm skin
  const throatNode = frontSurface.find(
    (n) => Math.abs(n.restX) < 0.04 && n.restY > 0.2 && n.restY < 0.35
  );
  assert.ok(throatNode && throatNode.customColor === 'rgba(182, 122, 90, 1.00)');

  // Tie stays dark navy
  const tieNode = frontSurface.find(
    (n) => Math.abs(n.restX) < 0.04 && n.restY > 0.4
  );
  assert.ok(tieNode && tieNode.customColor === 'rgba(18, 42, 92, 1.00)');

  // Outer blue shirt shoulders become dark charcoal suit boxes (never rgb(140, 192, 248))
  const outerShoulder = frontSurface.find((n) => n.restX > 0.34 && n.restY > 0.35);
  assert.ok(outerShoulder);
  const match = outerShoulder.customColor?.match(/rgba\((\d+),\s*(\d+),\s*(\d+)/);
  assert.ok(match);
  assert.ok(Number(match[1]) < 75 && Number(match[3]) < 95);
  assert.ok(
    !frontSurface.some(
      (n) => Math.abs(n.restX) >= 0.28 && n.customColor === 'rgba(140, 192, 248, 1.00)'
    )
  );
});

