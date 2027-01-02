import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcMemoryMatchScore,
  calcWindCoefficients,
  checkSnakeSelfCollision,
  clampDtScale,
  enqueueSnakeDir,
  roundedRectPath,
  swipeToDirection,
} from './gameHelpers';

test('clampDtScale normalizes 60Hz, 120Hz, and lag spikes safely', () => {
  assert.ok(Math.abs(clampDtScale(16.6667) - 1) < 0.01);
  assert.ok(Math.abs(clampDtScale(8.3333) - 0.5) < 0.01);
  assert.equal(clampDtScale(250), 2.2);
  assert.equal(clampDtScale(0), 1);
  assert.equal(clampDtScale(Number.NaN), 1);
});

test('enqueueSnakeDir blocks immediate 180-degree turn across rapid two-key bursts', () => {
  const current = { dx: 1, dy: 0 }; // Moving right
  // Reversing left directly is rejected
  assert.deepEqual(enqueueSnakeDir([], current, { dx: -1, dy: 0 }), []);

  // Rapid Up -> Left within one tick is accepted because Left is valid relative to Up
  const afterUp = enqueueSnakeDir([], current, { dx: 0, dy: -1 });
  assert.deepEqual(afterUp, [{ dx: 0, dy: -1 }]);
  const afterLeft = enqueueSnakeDir(afterUp, current, { dx: -1, dy: 0 });
  assert.deepEqual(afterLeft, [
    { dx: 0, dy: -1 },
    { dx: -1, dy: 0 },
  ]);

  // Third input in same tick is capped at 2 buffered steps
  assert.equal(
    enqueueSnakeDir(afterLeft, current, { dx: 0, dy: 1 }).length,
    2
  );
});

test('swipeToDirection resolves cardinal gestures with deadzone threshold', () => {
  assert.equal(swipeToDirection(8, 5, 22), null);
  assert.equal(swipeToDirection(36, 12, 22), 'R');
  assert.equal(swipeToDirection(-30, 8, 22), 'L');
  assert.equal(swipeToDirection(4, -28, 22), 'U');
  assert.equal(swipeToDirection(6, 40, 22), 'D');
});

test('roundedRectPath uses fallback quadratic curves when roundRect is absent', () => {
  const calls: string[] = [];
  const fakeCtx = {
    beginPath: () => calls.push('beginPath'),
    moveTo: () => calls.push('moveTo'),
    lineTo: () => calls.push('lineTo'),
    quadraticCurveTo: () => calls.push('quadraticCurveTo'),
    closePath: () => calls.push('closePath'),
  } as unknown as CanvasRenderingContext2D;

  roundedRectPath(fakeCtx, 10, 20, 40, 30, 6);
  assert.ok(calls.includes('beginPath'));
  assert.equal(calls.filter((c) => c === 'quadraticCurveTo').length, 4);
  assert.ok(calls.includes('closePath'));
});

test('checkSnakeSelfCollision allows moving into vacating tail unless growing', () => {
  const snake = [
    { x: 3, y: 2 },
    { x: 2, y: 2 },
    { x: 2, y: 3 },
    { x: 3, y: 3 },
  ];
  assert.equal(checkSnakeSelfCollision(snake, 3, 3, false), false);
  assert.equal(checkSnakeSelfCollision(snake, 3, 3, true), true);
  assert.equal(checkSnakeSelfCollision(snake, 2, 2, false), true);
});

test('calcMemoryMatchScore scales cleanly with streak multiplier', () => {
  assert.equal(calcMemoryMatchScore(1), 100);
  assert.equal(calcMemoryMatchScore(2), 150);
  assert.equal(calcMemoryMatchScore(4), 250);
  assert.equal(calcMemoryMatchScore(0), 100);
});

test('calcWindCoefficients reflects airfoil angle vs bluff bodies', () => {
  const foilZero = calcWindCoefficients('airfoil', 0);
  const foilSix = calcWindCoefficients('airfoil', 6);
  const plate = calcWindCoefficients('plate', 0);
  assert.equal(foilZero.cl, 0);
  assert.ok(foilSix.cl > 0.2);
  assert.ok(plate.cd > foilSix.cd);
});

