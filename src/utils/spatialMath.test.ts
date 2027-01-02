import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSpatialNodes,
  projectCloudNode,
  computeTunnelCardTransform,
  clamp01,
} from './spatialMath';

test('generateSpatialNodes returns deterministic count and valid finite coordinates', () => {
  const a = generateSpatialNodes(100, 42);
  const b = generateSpatialNodes(100, 42);
  assert.equal(a.length, 100);
  assert.deepEqual(a, b);
  for (const node of a) {
    assert.equal(Number.isFinite(node.restX), true);
    assert.equal(Number.isFinite(node.tunnelZ), true);
    assert.ok(node.size > 0);
  }
});

test('projectCloudNode stays visible and in front of camera even after large rotation timeDrift', () => {
  const nodes = generateSpatialNodes(20, 123);
  const pt0 = projectCloudNode(nodes[0], 0, 0, 0, 1440, 900, 0);
  const ptRotated = projectCloudNode(nodes[0], 0, 0, 0, 1440, 900, 3.14);
  assert.equal(Number.isFinite(pt0.x), true);
  assert.equal(Number.isFinite(pt0.y), true);
  assert.ok(pt0.scale > 0);
  assert.ok(pt0.alpha > 0.5);
  assert.ok(ptRotated.alpha > 0.5);
});

test('computeTunnelCardTransform hides cards at rest and far outside active Z window', () => {
  const atRest = computeTunnelCardTransform(0.22, -0.75, 0, 0, 1440, 900);
  assert.equal(atRest.visible, false);

  const far = computeTunnelCardTransform(0.9, -0.7, 0, 0.15, 1440, 900);
  assert.equal(far.visible, false);
  assert.equal(far.opacity, 0);

  const near = computeTunnelCardTransform(0.25, -0.75, 0.1, 0.22, 1440, 900);
  assert.equal(near.visible, true);
  assert.ok(near.opacity > 0.5);
  assert.ok(near.scale > 0.5);
});

test('clamp01 bounds values safely including NaN', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.8), 1);
  assert.equal(clamp01(0.42), 0.42);
  assert.equal(clamp01(Number.NaN), 0);
});
