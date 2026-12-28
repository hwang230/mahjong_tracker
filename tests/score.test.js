'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  dealerBonus,
  roundDeltas,
  roundAmountDeltas,
  totals,
  baseTotals,
  centsTotals,
  toMoney,
  formatMoney,
  nextDealer,
  rank,
} = require('../score.js');

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

test('discard win without dealer: winner +T, discarder -T, base +1/-1', () => {
  const res = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 4 });
  assert.deepEqual(res, { tai: [4, 0, -4, 0], base: [1, 0, -1, 0] });
  assert.equal(sum(res.tai), 0);
  assert.equal(sum(res.base), 0);
});

test('dealerBonus computes 1 + 2 * streak (0->1, 1->3, 2->5)', () => {
  assert.equal(dealerBonus(0), 1);
  assert.equal(dealerBonus(1), 3);
  assert.equal(dealerBonus(2), 5);
});

test('discard win with dealer bonus applies when dealer wins, discards, and not when uninvolved', () => {
  // dealer === winner (0), streak 2 => bonus 5 (1 + 2*2), total 8
  const resWin = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 3, dealer: 0, streak: 2 });
  assert.deepEqual(resWin, { tai: [8, 0, -8, 0], base: [1, 0, -1, 0] });
  assert.equal(sum(resWin.tai), 0);
  assert.equal(sum(resWin.base), 0);

  // dealer === discarder (2), streak 0 => bonus 1, total 4
  const resLose = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 3, dealer: 2, streak: 0 });
  assert.deepEqual(resLose, { tai: [4, 0, -4, 0], base: [1, 0, -1, 0] });
  assert.equal(sum(resLose.tai), 0);
  assert.equal(sum(resLose.base), 0);

  // dealer uninvolved (1), streak 5 => no bonus, total 3
  const resOther = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 3, dealer: 1, streak: 5 });
  assert.deepEqual(resOther, { tai: [3, 0, -3, 0], base: [1, 0, -1, 0] });
  assert.equal(sum(resOther.tai), 0);
  assert.equal(sum(resOther.base), 0);
});

test('selfdraw win deltas with dealer bonus per payer', () => {
  // winner 0, dealer 1, streak 1 => bonus 3 (1 + 1*2) for dealer (pays 5), others pay 2; winner gets 9
  const resNonDealer = roundDeltas({ type: 'selfdraw', winner: 0, tai: 2, dealer: 1, streak: 1 });
  assert.deepEqual(resNonDealer, { tai: [9, -5, -2, -2], base: [3, -1, -1, -1] });
  assert.equal(sum(resNonDealer.tai), 0);
  assert.equal(sum(resNonDealer.base), 0);

  // dealer === winner (2), streak 0 => bonus 1 for all 3 payers (each pays 3), winner gets 9
  const resDealer = roundDeltas({ type: 'selfdraw', winner: 2, tai: 2, dealer: 2, streak: 0 });
  assert.deepEqual(resDealer, { tai: [-3, -3, 9, -3], base: [-1, -1, 3, -1] });
  assert.equal(sum(resDealer.tai), 0);
  assert.equal(sum(resDealer.base), 0);
});

test('draw round returns all zeros and ignores winner/tai', () => {
  const res = roundDeltas({ type: 'draw' });
  assert.deepEqual(res, { tai: [0, 0, 0, 0], base: [0, 0, 0, 0] });
  assert.equal(sum(res.tai), 0);
  assert.equal(sum(res.base), 0);

  const resIgnored = roundDeltas({ type: 'draw', winner: 99, tai: 0, dealer: 0, streak: 3 });
  assert.deepEqual(resIgnored, { tai: [0, 0, 0, 0], base: [0, 0, 0, 0] });
});

test('0 additional TAI with dealer streak 1 counts only 3 TAI (no extra +1)', () => {
  const res = roundDeltas({ type: 'discard', winner: 0, discarder: 2, tai: 0, dealer: 0, streak: 1 });
  assert.deepEqual(res, { tai: [3, 0, -3, 0], base: [1, 0, -1, 0] });
  assert.equal(sum(res.tai), 0);

  const resSelf = roundDeltas({ type: 'selfdraw', winner: 0, tai: 0, dealer: 0, streak: 1 });
  assert.deepEqual(resSelf, { tai: [9, -3, -3, -3], base: [3, -1, -1, -1] });
  assert.equal(sum(resSelf.tai), 0);
});

test('roundDeltas throws on invalid inputs including dealer and streak', () => {
  assert.throws(() => roundDeltas({ type: 'discard', winner: 1, discarder: 1, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: null, tai: 2 }));

  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: -1 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 1.5 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 100 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: 1, tai: -2 }));

  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 4, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: -1, tai: 2 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: 4, tai: 2 }));

  assert.throws(() => roundDeltas({ type: 'unknown', winner: 0, tai: 1 }));

  // invalid dealer / streak
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 2, dealer: 4, streak: 0 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 2, dealer: 0, streak: -1 }));
  assert.throws(() => roundDeltas({ type: 'selfdraw', winner: 0, tai: 2, dealer: 0, streak: 1.5 }));
  assert.throws(() => roundDeltas({ type: 'discard', winner: 0, discarder: 1, tai: 2, dealer: 0, streak: 100 }));
});

test('totals and baseTotals sum mixed rounds and handle missing baseDeltas', () => {
  const r1 = roundDeltas({ type: 'discard', winner: 0, discarder: 1, tai: 4 });
  const r2 = roundDeltas({ type: 'selfdraw', winner: 2, tai: 2 });
  const r3 = roundDeltas({ type: 'draw' });
  const r4 = roundDeltas({ type: 'discard', winner: 3, discarder: 2, tai: 1 });

  const rounds = [
    { deltas: r1.tai, baseDeltas: r1.base },
    { deltas: r2.tai, baseDeltas: r2.base },
    { deltas: r3.tai }, // missing baseDeltas (back-compat)
    { deltas: r4.tai, baseDeltas: r4.base },
  ];

  const taiSum = totals(rounds);
  const baseSum = baseTotals(rounds);
  assert.deepEqual(taiSum, [2, -6, 5, -1]);
  assert.deepEqual(baseSum, [0, -2, 2, 0]);
  assert.equal(sum(taiSum), 0);
  assert.equal(sum(baseSum), 0);
});

test('toMoney supports 2-arg back-compat and base + TAI calculation', () => {
  assert.equal(toMoney(3, 0.1), 0.3);
  assert.equal(toMoney(-3, 0.1), -0.3);
  assert.equal(Object.is(toMoney(0, 0.5), -0), false);
  assert.equal(toMoney(0, 0.5), 0);
  assert.equal(toMoney(3, 2, 1, 5), 11);
  assert.equal(toMoney(-3, 2, -1, 5), -11);
  assert.equal(toMoney(0, 2, 0, 5), 0);
});

test('formatMoney formats signs, minus symbol, and whole numbers', () => {
  assert.equal(formatMoney(12.5), '+$12.50');
  assert.equal(formatMoney(-3), '\u2212$3');
  assert.equal(formatMoney(0), '$0');
  assert.equal(formatMoney(-0), '$0');
  assert.equal(formatMoney(5), '+$5');
  assert.equal(formatMoney(-0.25), '\u2212$0.25');
});

test('nextDealer rotates dealer and updates streak', () => {
  // dealer wins -> keep dealer, streak + 1
  assert.deepEqual(nextDealer({ dealer: 1, streak: 0, type: 'discard', winner: 1 }), { dealer: 1, streak: 1 });
  // draw -> keep dealer, streak + 1
  assert.deepEqual(nextDealer({ dealer: 2, streak: 3, type: 'draw', winner: null }), { dealer: 2, streak: 4 });
  // non-dealer wins with dealer 3 -> wraps to 0, streak 0
  assert.deepEqual(nextDealer({ dealer: 3, streak: 2, type: 'selfdraw', winner: 1 }), { dealer: 0, streak: 0 });
  // streak caps at 99
  assert.deepEqual(nextDealer({ dealer: 0, streak: 99, type: 'selfdraw', winner: 0 }), { dealer: 0, streak: 99 });
});

test('roundAmountDeltas calculates direct per-payer cents for discard, selfdraw, draw', () => {
  const d1 = roundAmountDeltas({ type: 'discard', winner: 0, discarder: 2, amount: 12.5 });
  assert.deepEqual(d1, [1250, 0, -1250, 0]);
  assert.equal(sum(d1), 0);

  const d2 = roundAmountDeltas({ type: 'selfdraw', winner: 1, amount: 5 });
  assert.deepEqual(d2, [-500, 1500, -500, -500]);
  assert.equal(sum(d2), 0);

  const d3 = roundAmountDeltas({ type: 'draw' });
  assert.deepEqual(d3, [0, 0, 0, 0]);

  assert.throws(() => roundAmountDeltas({ type: 'discard', winner: 0, discarder: 0, amount: 5 }));
  assert.throws(() => roundAmountDeltas({ type: 'discard', winner: 0, discarder: 1, amount: 0 }));
  assert.throws(() => roundAmountDeltas({ type: 'selfdraw', winner: 0, amount: -3 }));
  assert.throws(() => roundAmountDeltas({ type: 'selfdraw', winner: 0, amount: NaN }));
});

test('centsTotals and toMoney combine TAI, base, and direct cents accurately', () => {
  const rounds = [
    { deltas: [3, 0, -3, 0], baseDeltas: [1, 0, -1, 0] }, // TAI round, missing centsDeltas
    { deltas: [0, 0, 0, 0], baseDeltas: [0, 0, 0, 0], centsDeltas: [-500, 1500, -500, -500] },
  ];
  const taiSum = totals(rounds);
  const baseSum = baseTotals(rounds);
  const centsSum = centsTotals(rounds);
  assert.deepEqual(centsSum, [-500, 1500, -500, -500]);
  // Player 0: 3*2 + 1*5 - $5 = $6
  assert.equal(toMoney(taiSum[0], 2, baseSum[0], 5, centsSum[0]), 6);
  // Player 1: $15
  assert.equal(toMoney(taiSum[1], 2, baseSum[1], 5, centsSum[1]), 15);
  // Player 2: -3*2 - 1*5 - $5 = -$16
  assert.equal(toMoney(taiSum[2], 2, baseSum[2], 5, centsSum[2]), -16);
  // Player 3: -$5
  assert.equal(toMoney(taiSum[3], 2, baseSum[3], 5, centsSum[3]), -5);
});

test('rank sorts descending by value and preserves seat order on ties', () => {
  const players = [
    { name: 'Alice' },
    { name: 'Bob' },
    { name: 'Carol' },
    { name: 'Dave' },
  ];
  const ranked = rank(players, [12, -20, 12, 0]);
  assert.deepEqual(ranked, [
    { index: 0, name: 'Alice', value: 12 },
    { index: 2, name: 'Carol', value: 12 },
    { index: 3, name: 'Dave', value: 0 },
    { index: 1, name: 'Bob', value: -20 },
  ]);
});
