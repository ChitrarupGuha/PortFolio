import { CloudNode, createSeededRng } from './spatialMath';

export interface SampleOptions {
  /** Grid width/height used to sample the portrait */
  cols: number;
  rows: number;
  /** Natural image aspect ratio (width / height) to preserve 100% exact face proportions */
  aspectRatio?: number;
  /** Whether to auto-strip uniform outer studio background matching corner pixels */
  stripCornerBackground?: boolean;
  /** Tailors non-skin torso pixels below the chin into a dark charcoal suit & lapels */
  wearSuit?: boolean;
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Pure pixel-buffer sampler: converts an RGBA buffer (cols * rows * 4) into
 * 3D CloudNodes made strictly of small boxes (`isCardTile: true`), preserving
 * the exact aspect ratio and facial geometry without distortion.
 */
export function samplePixelGridToNodes(
  pixels: Uint8ClampedArray,
  options: SampleOptions
): CloudNode[] {
  const {
    cols,
    rows,
    aspectRatio = cols / Math.max(1, rows),
    stripCornerBackground = true,
    wearSuit = false,
  } = options;

  if (cols <= 0 || rows <= 0 || pixels.length < cols * rows * 4) {
    return [];
  }

  // Estimate studio backdrop color cleanly even when bottom corners contain shoulders/shirt.
  // Prefer top corners if they agree, otherwise fall back to matching 4-corner clusters.
  const topLeftIdx = 0;
  const topRightIdx = (cols - 1) * 4;
  const botLeftIdx = (rows - 1) * cols * 4;
  const botRightIdx = ((rows - 1) * cols + (cols - 1)) * 4;

  const corners = [topLeftIdx, topRightIdx, botLeftIdx, botRightIdx].filter(
    (idx) => pixels[idx + 3] > 20
  );

  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let hasUniformBackdrop = false;

  if (stripCornerBackground) {
    const tlValid = pixels[topLeftIdx + 3] > 20;
    const trValid = pixels[topRightIdx + 3] > 20;
    if (
      tlValid &&
      trValid &&
      colorDistance(
        pixels[topLeftIdx],
        pixels[topLeftIdx + 1],
        pixels[topLeftIdx + 2],
        pixels[topRightIdx],
        pixels[topRightIdx + 1],
        pixels[topRightIdx + 2]
      ) < 42
    ) {
      bgR = (pixels[topLeftIdx] + pixels[topRightIdx]) / 2;
      bgG = (pixels[topLeftIdx + 1] + pixels[topRightIdx + 1]) / 2;
      bgB = (pixels[topLeftIdx + 2] + pixels[topRightIdx + 2]) / 2;
      hasUniformBackdrop = true;
    } else if (corners.length >= 3) {
      for (const idx of corners) {
        bgR += pixels[idx];
        bgG += pixels[idx + 1];
        bgB += pixels[idx + 2];
      }
      bgR /= corners.length;
      bgG /= corners.length;
      bgB /= corners.length;
      let cornerSpread = 0;
      for (const idx of corners) {
        cornerSpread += colorDistance(
          pixels[idx],
          pixels[idx + 1],
          pixels[idx + 2],
          bgR,
          bgG,
          bgB
        );
      }
      cornerSpread /= corners.length;
      hasUniformBackdrop = cornerSpread < 42;
    }
  }

  // Border flood-fill (BFS) so only outer studio backdrop connected to the borders
  // is removed—never stripping inner white teeth, sclera, or glasses reflections.
  const totalPixels = cols * rows;
  const isBackdrop = new Uint8Array(totalPixels);
  if (hasUniformBackdrop) {
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (r: number, c: number) => {
      const pIdx = r * cols + c;
      if (visited[pIdx]) return;
      visited[pIdx] = 1;
      const offset = pIdx * 4;
      const a = pixels[offset + 3];
      const dist = colorDistance(
        pixels[offset],
        pixels[offset + 1],
        pixels[offset + 2],
        bgR,
        bgG,
        bgB
      );
      if (a < 28 || dist < 44) {
        isBackdrop[pIdx] = 1;
        queue[tail++] = pIdx;
      }
    };

    for (let c = 0; c < cols; c++) {
      tryEnqueue(0, c);
      tryEnqueue(rows - 1, c);
    }
    for (let r = 1; r < rows - 1; r++) {
      tryEnqueue(r, 0);
      tryEnqueue(r, cols - 1);
    }

    while (head < tail) {
      const curr = queue[head++];
      const cr = Math.floor(curr / cols);
      const cc = curr % cols;
      if (cr > 0) tryEnqueue(cr - 1, cc);
      if (cr < rows - 1) tryEnqueue(cr + 1, cc);
      if (cc > 0) tryEnqueue(cr, cc - 1);
      if (cc < cols - 1) tryEnqueue(cr, cc + 1);
    }

    // Remove up to 2px of bright neutral fringe (anti-aliased white border halo around dark hair/ears)
    // only where directly touching stripped backdrop and only when near-achromatic & bright.
    if (bgR > 210 && bgG > 210 && bgB > 210) {
      for (let pass = 0; pass < 2; pass++) {
        const haloRemove: number[] = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const pIdx = r * cols + c;
            if (isBackdrop[pIdx]) continue;
            const touchesBg =
              (r > 0 && isBackdrop[(r - 1) * cols + c]) ||
              (r < rows - 1 && isBackdrop[(r + 1) * cols + c]) ||
              (c > 0 && isBackdrop[r * cols + (c - 1)]) ||
              (c < cols - 1 && isBackdrop[r * cols + (c + 1)]);
            if (!touchesBg) continue;
            const off = pIdx * 4;
            const pr = pixels[off];
            const pg = pixels[off + 1];
            const pb = pixels[off + 2];
            const spread = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);
            const luma = 0.299 * pr + 0.587 * pg + 0.114 * pb;
            if (spread < 34 && luma > 138) {
              haloRemove.push(pIdx);
            }
          }
        }
        if (haloRemove.length === 0) break;
        for (const pIdx of haloRemove) {
          isBackdrop[pIdx] = 1;
        }
      }
    }
  }

  const rng = createSeededRng(1337901);
  const nodes: CloudNode[] = [];

  // Precompute foreground horizontal bounds per row so any headshot curves naturally
  // into a true 3D volumetric head, neck, and shoulder bust regardless of crop.
  let firstFgRow = rows;
  let lastFgRow = -1;
  const rowMinCol = new Int32Array(rows).fill(cols);
  const rowMaxCol = new Int32Array(rows).fill(-1);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pIdx = r * cols + c;
      if (isBackdrop[pIdx] || pixels[pIdx * 4 + 3] < 28) continue;
      if (c < rowMinCol[r]) rowMinCol[r] = c;
      if (c > rowMaxCol[r]) rowMaxCol[r] = c;
      if (r < firstFgRow) firstFgRow = r;
      if (r > lastFgRow) lastFgRow = r;
    }
  }

  if (lastFgRow < firstFgRow) {
    return [];
  }

  // Sample average crown hair color (top 22% of foreground) & upper shirt color (bottom 22%)
  // for natural 360-degree back-of-head & shoulder volume without mirroring front eyes/teeth.
  let hairSumR = 26;
  let hairSumG = 28;
  let hairSumB = 34;
  let hairCount = 0;
  let shirtSumR = 88;
  let shirtSumG = 148;
  let shirtSumB = 224;
  let shirtCount = 0;

  const fgHeight = Math.max(1, lastFgRow - firstFgRow + 1);
  const crownEndRow = firstFgRow + Math.floor(fgHeight * 0.22);
  const neckStartRow = firstFgRow + Math.floor(fgHeight * 0.64);
  const shoulderStartRow = firstFgRow + Math.floor(fgHeight * 0.76);

  for (let r = firstFgRow; r <= lastFgRow; r++) {
    for (let c = rowMinCol[r]; c <= rowMaxCol[r]; c++) {
      if (c < 0 || c >= cols) continue;
      const pIdx = r * cols + c;
      if (isBackdrop[pIdx]) continue;
      const off = pIdx * 4;
      const a = pixels[off + 3];
      if (a < 28) continue;
      const pr = pixels[off];
      const pg = pixels[off + 1];
      const pb = pixels[off + 2];
      const luma = 0.299 * pr + 0.587 * pg + 0.114 * pb;

      if (r <= crownEndRow && luma < 115) {
        hairSumR += pr;
        hairSumG += pg;
        hairSumB += pb;
        hairCount++;
      } else if (r >= shoulderStartRow) {
        shirtSumR += pr;
        shirtSumG += pg;
        shirtSumB += pb;
        shirtCount++;
      }
    }
  }

  const baseHairR = hairCount > 0 ? Math.round(hairSumR / hairCount) : 26;
  const baseHairG = hairCount > 0 ? Math.round(hairSumG / hairCount) : 28;
  const baseHairB = hairCount > 0 ? Math.round(hairSumB / hairCount) : 34;
  const baseShirtR = shirtCount > 0 ? Math.round(shirtSumR / shirtCount) : 88;
  const baseShirtG = shirtCount > 0 ? Math.round(shirtSumG / shirtCount) : 148;
  const baseShirtB = shirtCount > 0 ? Math.round(shirtSumB / shirtCount) : 224;

  // Preserve 100% exact face proportions without horizontal or vertical stretching
  const spanY = 1.02;
  const spanX = spanY * aspectRatio;
  const cellStepWorld = spanY / Math.max(1, rows - 1);
  // Scale box width relative to grid pitch so small boxes remain crisp & distinct cubes
  const pitchSize = cellStepWorld * 310 * 0.86;
  const cellBoxSize = Math.max(1.8, Math.min(9.5, pitchSize));
  // Spacing strictly smaller than cube width ensures zero hollow gaps when rotated 90 degrees
  const zStepWorld = Math.max(0.012, cellStepWorld * 0.78);

  // Pass 1: Precompute anatomical front & back Z surfaces per foreground cell
  // Use stable median head half-width so narrow neck rows don't abruptly cliff-drop Z vs face/shoulders
  const headHalfWidths: number[] = [];
  const headSampleStart = firstFgRow + Math.floor(fgHeight * 0.22);
  const headSampleEnd = firstFgRow + Math.floor(fgHeight * 0.56);
  for (let r = headSampleStart; r <= headSampleEnd; r++) {
    if (rowMaxCol[r] >= rowMinCol[r]) {
      headHalfWidths.push((rowMaxCol[r] - rowMinCol[r]) * 0.5);
    }
  }
  headHalfWidths.sort((a, b) => a - b);
  const refHeadHalfW =
    headHalfWidths.length > 0 ? headHalfWidths[Math.floor(headHalfWidths.length * 0.5)] : cols * 0.28;

  const headCenters: number[] = [];
  for (let r = headSampleStart; r <= headSampleEnd; r++) {
    if (rowMaxCol[r] >= rowMinCol[r]) {
      headCenters.push((rowMinCol[r] + rowMaxCol[r]) * 0.5);
    }
  }
  headCenters.sort((a, b) => a - b);
  const torsoCenterCol =
    headCenters.length > 0 ? headCenters[Math.floor(headCenters.length * 0.5)] : (cols - 1) * 0.5;
  const torsoHalfSpan = Math.max(4, cols * 0.48);

  const isFgGrid = new Uint8Array(totalPixels);
  const tRowGrid = new Float32Array(totalPixels);
  const radialGrid = new Float32Array(totalPixels);
  const frontZGrid = new Float32Array(totalPixels);
  const backZGrid = new Float32Array(totalPixels);
  const suitZoneGrid = new Uint8Array(totalPixels); // 0=none, 1=jacket body, 2=lapel, 3=lapel seam
  const fgRowSpan = Math.max(1, lastFgRow - firstFgRow);

  const smoothstep = (edge0: number, edge1: number, x: number) => {
    const tVal = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
    return tVal * tVal * (3 - 2 * tVal);
  };

  for (let row = firstFgRow; row <= lastFgRow; row++) {
    const minC = rowMinCol[row];
    const maxC = rowMaxCol[row];
    if (maxC < minC) continue;
    const rowCenter = (minC + maxC) * 0.5;
    const rawHalfW = Math.max(1, (maxC - minC) * 0.5);
    const vFg = (row - firstFgRow) / fgRowSpan;

    // Stabilized lateral half-width prevents abrupt Z-cliffs where neck meets chin/shoulders
    const neckBlend = smoothstep(0.56, 0.72, vFg) * (1 - smoothstep(0.76, 0.9, vFg));
    const effHalfW = rawHalfW * (1 - neckBlend) + Math.max(rawHalfW, refHeadHalfW * 0.78) * neckBlend;

    // Smoothly rounded cranial dome at top (no flat tin-can roof)
    const crownScale =
      vFg < 0.24 ? Math.sqrt(Math.max(0.24, 1 - Math.pow(1 - vFg / 0.24, 2))) : 1;
    // Gentle anatomical neck curve on front only (keeping back cranium -> nape spine continuous)
    const neckDist = (vFg - 0.69) / 0.11;
    const frontNeckTuck = 1 - 0.11 * Math.exp(-neckDist * neckDist);
    const backNeckTuck = 1 - 0.06 * Math.exp(-neckDist * neckDist);

    // Smooth transition from head cranium depth -> chest/shoulders depth (no sudden cliff at collar)
    const shoulderBlend = smoothstep(0.68, 0.84, vFg);
    const torsoBaseDepth = 0.172 * (1 - Math.max(0, vFg - 0.9) * 0.35);

    for (let col = minC; col <= maxC; col++) {
      const pIdx = row * cols + col;
      if (isBackdrop[pIdx] || pixels[pIdx * 4 + 3] < 28) continue;

      const idx = pIdx * 4;
      const lum = (0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2]) / 255;
      const tRow = Math.max(-1, Math.min(1, (col - rowCenter) / rawHalfW));
      const tCurve = Math.max(-1, Math.min(1, (col - rowCenter) / effHalfW));
      // Keep >= 0.25 residual thickness at silhouette perimeter so 90deg z=0 wraps smoothly instead of razor-splitting
      const radialCurve = Math.sqrt(Math.max(0.065, 1 - tCurve * tCurve * 0.935));

      // Gentle mid-face nasal relief for authentic side silhouette without altering front X/Y
      let noseBump = 0;
      if (row < neckStartRow && Math.abs(tRow) < 0.24 && vFg > 0.34 && vFg < 0.58) {
        const nx = tRow / 0.24;
        const ny = (vFg - 0.46) / 0.12;
        noseBump = 0.025 * (1 - nx * nx) * (1 - ny * ny);
      }

      const microRelief = (0.5 - lum) * 0.012 * radialCurve;
      const headFrontPeak = 0.212 * crownScale * frontNeckTuck;
      const headBackPeak = 0.228 * crownScale * backNeckTuck;

      let suitZone = 0;
      let suitRelief = 0;
      if (wearSuit && vFg >= 0.72) {
        const pr = pixels[idx];
        const pg = pixels[idx + 1];
        const pb = pixels[idx + 2];
        const absDx = Math.abs(col - torsoCenterCol) / torsoHalfSpan;
        const isWarmSkin = pr > pg + 4 && pr > pb + 8;
        const isGarmentBlue = pb > pr + 8;
        const isUpperChinCenter = vFg < 0.80 && absDx < 0.22 && !isGarmentBlue;

        if (!isWarmSkin && !isUpperChinCenter && (isGarmentBlue || absDx >= 0.24)) {
          const isTieKnot = vFg >= 0.84 && absDx < 0.115;
          const ty = Math.max(0, Math.min(1, (vFg - 0.76) / 0.24));
          const vHalf = vFg < 0.79 ? 0.265 : 0.25 - ty * 0.13;
          const lapelWidth =
            ty < 0.24
              ? 0.11
              : ty < 0.34
                ? 0.072
                : 0.165 - (ty - 0.34) * 0.05;
          const lapelOuter = vHalf + lapelWidth;

          if (absDx < vHalf) {
            if (vFg >= 0.79 && !isTieKnot && isGarmentBlue) {
              suitZone = 4; // crisp dress-shirt V flanking the tie
              suitRelief = 0.002;
            }
          } else if (vFg < 0.77) {
            suitZone = 1; // smooth suit shoulder seam
            suitRelief = 0.006;
          } else if (Math.abs(absDx - lapelOuter) < 0.032) {
            suitZone = 3; // crisp lapel outer fold seam
            suitRelief = 0.009;
          } else if (absDx < lapelOuter) {
            suitZone = 2; // tailored notched lapel
            suitRelief = 0.016;
          } else {
            suitZone = 1; // suit jacket body / shoulders
            suitRelief = 0.006;
          }
        }
      }

      // Taper outer shoulder sleeves slightly shallower so chest/shoulders look sleek from 90deg
      const shoulderSleeveFactor = 1 - shoulderBlend * 0.22 * (tRow * tRow);
      const frontPeak =
        (headFrontPeak * (1 - shoulderBlend) + torsoBaseDepth * shoulderBlend) * shoulderSleeveFactor;
      const backPeak =
        (headBackPeak * (1 - shoulderBlend) + (torsoBaseDepth + 0.008) * shoulderBlend) *
        shoulderSleeveFactor;

      isFgGrid[pIdx] = 1;
      suitZoneGrid[pIdx] = suitZone;
      tRowGrid[pIdx] = tRow;
      radialGrid[pIdx] = radialCurve;
      frontZGrid[pIdx] = Math.min(-0.014, -(radialCurve * frontPeak + noseBump + microRelief + suitRelief));
      backZGrid[pIdx] = Math.max(0.016, radialCurve * backPeak + 0.004);
    }
  }

  // Pass 2: Emit front face boxes, back shell boxes, adaptive Z-slope seam fills, and side caps
  let id = 0;
  for (let row = firstFgRow; row <= lastFgRow; row++) {
    const minC = rowMinCol[row];
    const maxC = rowMaxCol[row];
    if (maxC < minC) continue;

    for (let col = minC; col <= maxC; col++) {
      const pixelIdx = row * cols + col;
      if (!isFgGrid[pixelIdx]) continue;

      const idx = pixelIdx * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const a = pixels[idx + 3];

      const u = col / Math.max(1, cols - 1) - 0.5;
      const v = row / Math.max(1, rows - 1) - 0.5;
      const restX = u * spanX;
      const restY = v * spanY - 0.04;

      const tRow = tRowGrid[pixelIdx];
      const radialCurve = radialGrid[pixelIdx];
      const frontRestZ = frontZGrid[pixelIdx];
      const backRestZ = backZGrid[pixelIdx];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      const t = pixelIdx / totalPixels;
      const tunnelAngle = t * Math.PI * 18 + rng() * 0.5;
      const tunnelRadius = 0.42 + rng() * 1.35;
      const alphaStr = (a / 255).toFixed(2);

      // Soften bright neutral rim fringe only on extreme perimeter silhouette
      let fr = r;
      let fg = g;
      let fb = b;
      const suitZone = suitZoneGrid[pixelIdx];
      if (suitZone > 0) {
        const woolGrain = ((row * 7 + col * 13) % 5) - 2;
        const upNeighborFg = row > 0 && isFgGrid[(row - 1) * cols + col] === 1;
        const isShoulderEdge = !upNeighborFg || Math.abs(tRow) > 0.88;
        if (suitZone === 4) {
          // Crisp ice-white tailored dress shirt V & collar framing the tie
          const shirtShade = Math.round((lum - 0.5) * 14);
          fr = Math.max(198, Math.min(246, 228 + shirtShade));
          fg = Math.max(206, Math.min(248, 234 + shirtShade));
          fb = Math.max(218, Math.min(252, 246 + shirtShade));
        } else if (suitZone === 2) {
          // Crisp notched slate-charcoal suit lapel
          const foldShade = Math.round(lum * 10) + woolGrain;
          fr = Math.max(18, Math.min(255, 58 + foldShade));
          fg = Math.max(22, Math.min(255, 68 + foldShade));
          fb = Math.max(30, Math.min(255, 88 + foldShade));
        } else if (suitZone === 3) {
          // Dark tailored lapel fold seam line
          fr = 20;
          fg = 25;
          fb = 35;
        } else {
          // Tailored dark charcoal-midnight jacket shoulders & chest with subtle top-rim highlight
          const rimLift = isShoulderEdge ? 16 : Math.round(lum * 8);
          fr = Math.max(14, Math.min(255, 32 + rimLift + woolGrain));
          fg = Math.max(18, Math.min(255, 39 + rimLift + woolGrain));
          fb = Math.max(26, Math.min(255, 52 + rimLift + woolGrain));
        }
      } else {
        const fSpread = Math.max(r, g, b) - Math.min(r, g, b);
        if (Math.abs(tRow) > 0.94 && row < shoulderStartRow && fSpread < 22 && lum > 0.68) {
          fr = Math.round(r * 0.45 + baseHairR * 0.55);
          fg = Math.round(g * 0.45 + baseHairG * 0.55);
          fb = Math.round(b * 0.45 + baseHairB * 0.55);
        }
      }

      const sideR = Math.max(8, Math.round(fr * 0.65));
      const sideG = Math.max(10, Math.round(fg * 0.65));
      const sideB = Math.max(14, Math.round(fb * 0.7));

      nodes.push({
        id: id++,
        restX,
        restY,
        restZ: frontRestZ,
        tunnelX: Math.cos(tunnelAngle) * tunnelRadius,
        tunnelY: Math.sin(tunnelAngle) * tunnelRadius * 0.76,
        tunnelZ: 0.15 + t * 4.4 + rng() * 0.35,
        size: cellBoxSize,
        hueIndex: 0,
        isCardTile: true,
        aspect: 1,
        customColor: `rgba(${fr}, ${fg}, ${fb}, ${alphaStr})`,
        sideColor: `rgba(${sideR}, ${sideG}, ${sideB}, ${alphaStr})`,
      });

      // Matching back hemisphere color (hair cranium, temple-to-nape blend, and back suit/collar)
      let br = baseHairR;
      let bg = baseHairG;
      let bb = baseHairB;

      if (row >= shoulderStartRow) {
        if (wearSuit) {
          const isBackCollar =
            Math.abs(tRow) < 0.36 && row < shoulderStartRow + Math.max(2, Math.floor(fgHeight * 0.07));
          const shade = isBackCollar ? 0.85 : 1 - radialCurve * 0.12;
          br = Math.round(30 * shade);
          bg = Math.round(36 * shade);
          bb = Math.round(48 * shade);
        } else {
          const edgeCol = tRow < 0 ? Math.min(maxC, minC + 2) : Math.max(minC, maxC - 2);
          const eIdx = row * cols + edgeCol;
          const eOff = eIdx * 4;
          const useEdge = isFgGrid[eIdx] === 1;
          const sr = useEdge ? pixels[eOff] : baseShirtR;
          const sg = useEdge ? pixels[eOff + 1] : baseShirtG;
          const sb = useEdge ? pixels[eOff + 2] : baseShirtB;
          const isBackCollar =
            Math.abs(tRow) < 0.36 && row < shoulderStartRow + Math.max(2, Math.floor(fgHeight * 0.07));
          const shade = isBackCollar ? 0.38 : 0.78 - radialCurve * 0.08;
          br = Math.round(sr * shade);
          bg = Math.round(sg * shade);
          bb = Math.round(sb * Math.min(0.94, shade + 0.06));
        }
      } else if (row >= neckStartRow) {
        const neckT = (row - neckStartRow) / Math.max(1, shoulderStartRow - neckStartRow);
        br = Math.round(baseHairR * (1 - neckT * 0.45) + 46 * neckT);
        bg = Math.round(baseHairG * (1 - neckT * 0.45) + 40 * neckT);
        bb = Math.round(baseHairB * (1 - neckT * 0.45) + 44 * neckT);
      } else {
        const grain = Math.round((rng() - 0.5) * 14 + radialCurve * 12);
        br = Math.max(12, Math.min(255, baseHairR + grain));
        bg = Math.max(14, Math.min(255, baseHairG + grain));
        bb = Math.max(18, Math.min(255, baseHairB + grain + 4));
      }

      const backSideR = Math.max(6, Math.round(br * 0.6));
      const backSideG = Math.max(8, Math.round(bg * 0.6));
      const backSideB = Math.max(10, Math.round(bb * 0.66));

      nodes.push({
        id: id++,
        restX,
        restY,
        restZ: backRestZ,
        tunnelX: -Math.cos(tunnelAngle) * tunnelRadius,
        tunnelY: Math.sin(tunnelAngle) * tunnelRadius * 0.76,
        tunnelZ: 0.25 + t * 4.4 + rng() * 0.35,
        size: cellBoxSize,
        hueIndex: 0,
        isCardTile: true,
        aspect: 1,
        customColor: `rgba(${br}, ${bg}, ${bb}, 1.00)`,
        sideColor: `rgba(${backSideR}, ${backSideG}, ${backSideB}, 1.00)`,
        isVolumeFill: true,
      });

      // Check 4-neighbors to detect boundary edges or steep 3D curvature slopes
      const upIdx = row > 0 ? (row - 1) * cols + col : -1;
      const dnIdx = row < rows - 1 ? (row + 1) * cols + col : -1;
      const lfIdx = col > 0 ? row * cols + (col - 1) : -1;
      const rtIdx = col < cols - 1 ? row * cols + (col + 1) : -1;

      const isOuterBoundary =
        row <= firstFgRow + 1 ||
        row >= lastFgRow - 1 ||
        col <= minC + 1 ||
        col >= maxC - 1 ||
        upIdx < 0 ||
        !isFgGrid[upIdx] ||
        dnIdx < 0 ||
        !isFgGrid[dnIdx] ||
        lfIdx < 0 ||
        !isFgGrid[lfIdx] ||
        rtIdx < 0 ||
        !isFgGrid[rtIdx];

      if (isOuterBoundary || Math.abs(tRow) >= 0.84) {
        // Waterproof perimeter & flank Z-wall bridging frontRestZ -> backRestZ with <= 0.78 cell spacing
        const spanZ = backRestZ - frontRestZ;
        const wallSteps = Math.max(1, Math.floor(spanZ / zStepWorld));
        for (let s = 1; s <= wallSteps; s++) {
          const frac = s / (wallSteps + 1);
          const midZ = frontRestZ + spanZ * frac;
          if (midZ <= frontRestZ + 0.0005 || midZ >= backRestZ - 0.0005) continue;
          // Smooth S-curve color transition so skin/ear meets hair softly behind z=0 without a vertical stripe
          const colorBlend = Math.min(1, Math.pow(frac, 0.75) * 1.15);
          const mr = Math.round(fr * (1 - colorBlend) + br * colorBlend);
          const mg = Math.round(fg * (1 - colorBlend) + bg * colorBlend);
          const mb = Math.round(fb * (1 - colorBlend) + bb * colorBlend);
          nodes.push({
            id: id++,
            restX,
            restY,
            restZ: midZ,
            tunnelX: Math.cos(tunnelAngle + frac * 2.1) * tunnelRadius,
            tunnelY: Math.sin(tunnelAngle + frac * 2.1) * tunnelRadius * 0.76,
            tunnelZ: 0.18 + t * 4.4 + rng() * 0.35,
            size: cellBoxSize * 1.04,
            hueIndex: 0,
            isCardTile: true,
            aspect: 1,
            customColor: `rgba(${mr}, ${mg}, ${mb}, 1.00)`,
            sideColor: `rgba(${Math.max(8, Math.round(mr * 0.68))}, ${Math.max(10, Math.round(mg * 0.68))}, ${Math.max(12, Math.round(mb * 0.72))}, 1.00)`,
            isVolumeFill: true,
          });
        }
      } else {
        // Steep-slope gap sealer on interior curved flanks (temples, cheeks, jaw, shoulders)
        let maxNeighborFrontZ = frontRestZ;
        let minNeighborBackZ = backRestZ;
        const neighbors = [upIdx, dnIdx, lfIdx, rtIdx];
        for (let ni = 0; ni < neighbors.length; ni++) {
          const nb = neighbors[ni];
          if (nb >= 0 && isFgGrid[nb]) {
            if (frontZGrid[nb] > maxNeighborFrontZ) maxNeighborFrontZ = frontZGrid[nb];
            if (backZGrid[nb] < minNeighborBackZ) minNeighborBackZ = backZGrid[nb];
          }
        }

        const frontGap = maxNeighborFrontZ - frontRestZ;
        if (frontGap > zStepWorld) {
          const steps = Math.max(1, Math.floor(frontGap / zStepWorld));
          for (let s = 1; s <= steps; s++) {
            const zPos = frontRestZ + (frontGap * s) / (steps + 1);
            const shade = 0.95 - (s / (steps + 1)) * 0.12;
            const sr = Math.round(fr * shade);
            const sg = Math.round(fg * shade);
            const sb = Math.round(fb * shade);
            nodes.push({
              id: id++,
              restX,
              restY,
              restZ: zPos,
              tunnelX: Math.cos(tunnelAngle + s * 0.7) * tunnelRadius,
              tunnelY: Math.sin(tunnelAngle + s * 0.7) * tunnelRadius * 0.76,
              tunnelZ: 0.18 + t * 4.4 + rng() * 0.35,
              size: cellBoxSize * 1.02,
              hueIndex: 0,
              isCardTile: true,
              aspect: 1,
              customColor: `rgba(${sr}, ${sg}, ${sb}, 1.00)`,
              sideColor: `rgba(${Math.max(8, Math.round(sr * 0.7))}, ${Math.max(10, Math.round(sg * 0.7))}, ${Math.max(12, Math.round(sb * 0.74))}, 1.00)`,
              isVolumeFill: true,
            });
          }
        }

        const backGap = backRestZ - minNeighborBackZ;
        if (backGap > zStepWorld) {
          const steps = Math.max(1, Math.floor(backGap / zStepWorld));
          for (let s = 1; s <= steps; s++) {
            const zPos = backRestZ - (backGap * s) / (steps + 1);
            const shade = 0.94 - (s / (steps + 1)) * 0.1;
            const sr = Math.round(br * shade);
            const sg = Math.round(bg * shade);
            const sb = Math.round(bb * shade);
            nodes.push({
              id: id++,
              restX,
              restY,
              restZ: zPos,
              tunnelX: -Math.cos(tunnelAngle + s * 0.7) * tunnelRadius,
              tunnelY: Math.sin(tunnelAngle + s * 0.7) * tunnelRadius * 0.76,
              tunnelZ: 0.22 + t * 4.4 + rng() * 0.35,
              size: cellBoxSize * 1.02,
              hueIndex: 0,
              isCardTile: true,
              aspect: 1,
              customColor: `rgba(${sr}, ${sg}, ${sb}, 1.00)`,
              sideColor: `rgba(${Math.max(6, Math.round(sr * 0.68))}, ${Math.max(8, Math.round(sg * 0.68))}, ${Math.max(10, Math.round(sb * 0.72))}, 1.00)`,
              isVolumeFill: true,
            });
          }
        }
      }
      if (
        !isOuterBoundary &&
        Math.abs(tRow) <= 0.78 &&
        row > firstFgRow + 1 &&
        row < lastFgRow - 1
      ) {
        const coreR = row >= shoulderStartRow ? Math.max(18, Math.round(br * 0.72)) : Math.max(14, Math.round(br * 0.68));
        const coreG = row >= shoulderStartRow ? Math.max(24, Math.round(bg * 0.72)) : Math.max(14, Math.round(bg * 0.68));
        const coreB = row >= shoulderStartRow ? Math.max(32, Math.round(bb * 0.78)) : Math.max(18, Math.round(bb * 0.72));
        nodes.push({
          id: id++,
          restX,
          restY,
          restZ: 0.005,
          tunnelX: Math.cos(tunnelAngle + 1.5) * tunnelRadius,
          tunnelY: Math.sin(tunnelAngle + 1.5) * tunnelRadius * 0.76,
          tunnelZ: 0.2 + t * 4.4 + rng() * 0.35,
          size: cellBoxSize * 1.24,
          hueIndex: 0,
          isCardTile: true,
          aspect: 1,
          customColor: `rgba(${coreR}, ${coreG}, ${coreB}, 1.00)`,
          sideColor: `rgba(${coreR}, ${coreG}, ${coreB}, 1.00)`,
          isVolumeFill: true,
        });
      }
    }
  }

  return nodes;
}

/**
 * Browser helper: loads a user-selected photo (e.g. LinkedIn portrait) onto an
 * offscreen canvas, preserves natural aspect ratio, and returns 3D box nodes.
 */
export function imageSourceToCloudNodes(
  src: string,
  gridMax = 62,
  wearSuit = true
): Promise<CloudNode[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const natW = Math.max(1, img.naturalWidth || img.width);
      const natH = Math.max(1, img.naturalHeight || img.height);
      const aspectRatio = natW / natH;

      const cols =
        aspectRatio >= 1 ? gridMax : Math.max(12, Math.round(gridMax * aspectRatio));
      const rows =
        aspectRatio >= 1 ? Math.max(12, Math.round(gridMax / aspectRatio)) : gridMax;

      const offscreen = document.createElement('canvas');
      offscreen.width = cols;
      offscreen.height = rows;
      const ctx = offscreen.getContext('2d');
      if (!ctx) {
        resolve([]);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, cols, rows);
      const imgData = ctx.getImageData(0, 0, cols, rows);
      const nodes = samplePixelGridToNodes(imgData.data, {
        cols,
        rows,
        aspectRatio,
        stripCornerBackground: true,
        wearSuit,
      });
      resolve(nodes);
    };
    img.onerror = () => reject(new Error('Failed to load portrait image.'));
    img.src = src;
  });
}
