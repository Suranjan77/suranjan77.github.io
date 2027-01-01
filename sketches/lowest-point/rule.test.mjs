import test from 'node:test';
import assert from 'node:assert/strict';
import { heights, inspect, walk } from './rule.mjs';

test('fixture heights and neighbour inspection', () => {
  assert.deepEqual(heights, [0, 4, 2, 3]);
  assert.deepEqual(inspect(0), { neighbours: [1], next: null });
  assert.deepEqual(inspect(1), { neighbours: [0, 2], next: 0 });
  assert.deepEqual(inspect(2), { neighbours: [1, 3], next: null });
  assert.deepEqual(inspect(3), { neighbours: [2], next: 2 });
});

test('walk includes start and endpoint', () => {
  assert.deepEqual(walk(0), [0]);
  assert.deepEqual(walk(1), [1, 0]);
  assert.deepEqual(walk(2), [2]);
  assert.deepEqual(walk(3), [3, 2]);
});

test('inspection rejects out of bounds indices', () => {
  assert.throws(() => inspect(-1), RangeError);
  assert.throws(() => inspect(4), RangeError);
});
