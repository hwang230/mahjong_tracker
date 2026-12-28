'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { roundDeltas, totals, toMoney, formatMoney, rank } = require('../score.js');

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

test('discard win deltas: winner +T, discarder -T, others 0', () => {
  const deltas = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 4 });
  assert.deepEqual(deltas, [4, 0, -4, 0]);
  assert.equal(sum(deltas), 0);
});

test('selfdraw win deltas: winner +3T, each other -T', () => {
  const deltas = roundDeltas({ type: 'selfdraw', winner: 2, tai: 3 });
  assert.deepEqual(deltas, [-3, -3, 9, -3]);
  assert.equal(sum(deltas), 0);
});

test('draw round returns all zeros and ignores winner/tai', () => {
  const deltas = roundDeltas({ type: 'draw' });
  assert.deepEqual(deltas, [0, 0, 0, 0]);
  assert.equal(sum(deltas), 0);

  const deltasIgnored = roundDeltas({ type: 'draw', winner: 99, tai: 0 });
  assert.deepEqual(deltasIgnored, [0, 0, 0, 0]);
});

test('roundDeltas throws on invalid inputs', () => {
  // winner === discarder
  assert.throws(() => roundDeltas({ type: 'discard', winner: 1, discarder: 1, tai: 2 }));

  // missing discarder on discard win
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: null, tai: 2 }));

  // invalid TAI: 0, 1.5, 100, negative
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 0 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 1.5 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 100 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: 1, tai: -2 }));

  // winner / discarder out of range
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 4, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: -1, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: 4, tai: 2 }));

  // invalid type
  assert.throws(() => roundDeltas({ type: 'unknown', winner: 0, tai: 1 }));
});

test('totals sums mixed rounds accurately and preserves zero-sum', () => {
  const rounds = [
    { deltas: roundDeltas({ type: 'discard', winner: 0, discarder: 1, tai: 4 }) },
    { deltas: roundDeltas({ type: 'selfdraw', winner: 2, tai: 2 }) },
    { deltas: roundDeltas({ type: 'draw' }) },
    { deltas: roundDeltas({ type: 'discard', winner: 3, discarder: 2, tai: 1 }) },
  ];
  const result = totals(rounds);
  assert.deepEqual(result, [2, -6, 5, -1]);
  assert.equal(sum(result), 0);
});

test('toMoney avoids floating-point drift and negative zero', () => {
  assert.equal(toMoney(3, 0.1), 0.3);
  assert.equal(toMoney(-3, 0.1), -0.3);
  assert.equal(Object.is(toMoney(0, 0.5), -0), false);
  assert.equal(toMoney(0, 0.5), 0);
  assert.equal(toMoney(4, 0.5), 2);
});

test('formatMoney formats signs, minus symbol, and whole numbers', () => {
  assert.equal(formatMoney(12.5), '+$12.50');
  assert.equal(formatMoney(-3), '\u2212$3');
  assert.equal(formatMoney(0), '$0');
  assert.equal(formatMoney(-0), '$0');
  assert.equal(formatMoney(5), '+$5');
  assert.equal(formatMoney(-0.25), '\u2212$0.25');
});

test('rank sorts descending by TAI and preserves seat order on ties', () => {
  const players = [
    { name: 'Alice' },
    { name: 'Bob' },
    { name: 'Carol' },
    { name: 'Dave' },
  ];
  const ranked = rank(players, [2, -4, 2, 0]);
  assert.deepEqual(ranked, [
    { index: 0, name: 'Alice', tai: 2 },
    { index: 2, name: 'Carol', tai: 2 },
    { index: 3, name: 'Dave', tai: 0 },
    { index: 1, name: 'Bob', tai: -4 },
  ]);
});
