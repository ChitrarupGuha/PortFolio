import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScrollAssemblyProgress,
  easeOutQuint,
  evaluateVoxelFrame,
  formatMetricStep,
  generateAssemblyVoxels,
  getCapabilityPartTransform,
} from './assemblyField';

test('generateAssemblyVoxels produces deterministic bounded layout-anchored particles', () => {
  const a = generateAssemblyVoxels(240, 99123);
  const b = generateAssemblyVoxels(240, 99123);
  assert.equal(a.length, 240);
  assert.deepEqual(a, b);
  for (const v of a) {
    assert.ok(v.tx >= 0 && v.tx <= 1);
    assert.ok(v.ty >= 0 && v.ty <= 1);
    assert.ok(v.size > 0 && Number.isFinite(v.size));
    assert.ok(v.delay >= 0 && v.delay < 0.5);
  }
});

test('evaluateVoxelFrame converges scattered particles to exact target coordinates and fades out', () => {
  const [voxel] = generateAssemblyVoxels(1, 202604);
  const dispersed = evaluateVoxelFrame(voxel, 0);
  const mid = evaluateVoxelFrame(voxel, 0.5);
  const assembled = evaluateVoxelFrame(voxel, 1);

  const distStart = Math.hypot(dispersed.x - voxel.tx, dispersed.y - voxel.ty);
  const distMid = Math.hypot(mid.x - voxel.tx, mid.y - voxel.ty);
  const distEnd = Math.hypot(assembled.x - voxel.tx, assembled.y - voxel.ty);

  assert.ok(distStart > distEnd);
  assert.ok(distMid < distStart || mid.alpha > 0);
  assert.equal(Number(distEnd.toFixed(6)), 0);
  assert.equal(assembled.alpha, 0);
  assert.equal(easeOutQuint(0), 0);
  assert.equal(easeOutQuint(1), 1);
});

test('computeScrollAssemblyProgress scrambles above, builds in view, and disintegrates when scrolled past', () => {
  const vh = 900;
  // Below viewport (not entered yet)
  assert.equal(computeScrollAssemblyProgress(950, 1750, vh), 0);
  // Entering viewport midway
  const entering = computeScrollAssemblyProgress(580, 1380, vh);
  assert.ok(entering > 0 && entering < 1);
  // Centered reading zone
  assert.equal(computeScrollAssemblyProgress(120, 820, vh), 1);
  // Scrolling past downward (disintegrating)
  const exiting = computeScrollAssemblyProgress(-450, 260, vh);
  assert.ok(exiting > 0 && exiting < 1);
  // Scrolled fully past above viewport
  assert.equal(computeScrollAssemblyProgress(-900, 30, vh), 0);
});

test('formatMetricStep grows integers from 1 up to exact target suffix and formats decimals cleanly', () => {
  const builds = { value: '10+', target: 10, decimals: 0, suffix: '+', onlySuffixAtEnd: true };
  assert.equal(formatMetricStep(builds, 0), '1');
  assert.ok(['2', '3', '4', '5', '6', '7', '8', '9'].includes(formatMetricStep(builds, 0.25)));
  assert.equal(formatMetricStep(builds, 1), '10+');

  const months = { value: '6 mo', target: 6, decimals: 0, suffix: ' mo' };
  assert.equal(formatMetricStep(months, 0), '1 mo');
  assert.equal(formatMetricStep(months, 1), '6 mo');

  const certs = { value: '7', target: 7, decimals: 0, suffix: '' };
  assert.equal(formatMetricStep(certs, 0), '1');
  assert.equal(formatMetricStep(certs, 1), '7');

  const acc = { value: '89.81%', target: 89.81, decimals: 2, suffix: '%' };
  assert.equal(formatMetricStep(acc, 0), '1.00%');
  assert.equal(formatMetricStep(acc, 1), '89.81%');
});

test('getCapabilityPartTransform flies index, title, and description from distinct axes into exact slot', () => {
  const idx0 = getCapabilityPartTransform(0, 0, 'index');
  const title0 = getCapabilityPartTransform(0, 0, 'title');
  const desc0 = getCapabilityPartTransform(0, 0, 'description');
  assert.ok(idx0.tx < 0);
  assert.ok(desc0.tx > 0);
  assert.ok(Math.abs(title0.ty) > 0);

  for (const row of [0, 1, 2, 3]) {
    for (const part of ['index', 'title', 'description', 'divider'] as const) {
      const done = getCapabilityPartTransform(1, row, part);
      assert.equal(done.settled, true);
      assert.equal(done.tx, 0);
      assert.equal(done.ty, 0);
      assert.equal(done.rotateDeg, 0);
      assert.equal(done.scale, 1);
      assert.equal(done.opacity, 1);
    }
  }
});
