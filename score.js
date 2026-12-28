(function (root) {
  'use strict';

  const VALID_TYPES = new Set(['discard', 'selfdraw', 'draw']);

  function isSeatIndex(n) {
    return Number.isInteger(n) && n >= 0 && n <= 3;
  }

  function roundDeltas({ type, winner, discarder, tai } = {}) {
    if (!VALID_TYPES.has(type)) {
      throw new Error(`Invalid round type: ${type}`);
    }

    if (type === 'draw') {
      return [0, 0, 0, 0];
    }

    if (!isSeatIndex(winner)) {
      throw new Error(`Invalid winner seat index: ${winner}`);
    }

    if (!Number.isInteger(tai) || tai < 1 || tai > 99) {
      throw new Error(`TAI must be an integer between 1 and 99, got: ${tai}`);
    }

    if (type === 'discard') {
      if (!isSeatIndex(discarder)) {
        throw new Error(`Invalid discarder seat index: ${discarder}`);
      }
      if (discarder === winner) {
        throw new Error('Discarder cannot be the same player as winner');
      }
      const deltas = [0, 0, 0, 0];
      deltas[winner] = tai;
      deltas[discarder] = -tai;
      return deltas;
    }

    // selfdraw
    const deltas = [-tai, -tai, -tai, -tai];
    deltas[winner] = 3 * tai;
    return deltas;
  }

  function totals(rounds) {
    const sum = [0, 0, 0, 0];
    if (!Array.isArray(rounds)) return sum;
    for (const round of rounds) {
      if (!round || !Array.isArray(round.deltas)) continue;
      for (let i = 0; i < 4; i++) {
        sum[i] += Number(round.deltas[i]) || 0;
      }
    }
    return sum;
  }

  function toMoney(taiUnits, value) {
    const amount = Math.round(taiUnits * value * 100) / 100;
    return Object.is(amount, -0) || amount === 0 ? 0 : amount;
  }

  function formatMoney(n) {
    const val = Object.is(n, -0) ? 0 : Number(n);
    if (!Number.isFinite(val) || val === 0) {
      return '$0';
    }
    const fixed = Math.abs(val).toFixed(2);
    if (fixed === '0.00') {
      return '$0';
    }
    const sign = val > 0 ? '+' : '\u2212';
    const numStr = fixed.endsWith('.00') ? fixed.slice(0, -3) : fixed;
    return `${sign}$${numStr}`;
  }

  function rank(players, totalsArr) {
    const safeTotals = Array.isArray(totalsArr) ? totalsArr : [0, 0, 0, 0];
    return players
      .map((player, index) => ({
        index,
        name: player && typeof player.name === 'string' ? player.name : `Player ${index + 1}`,
        tai: Number(safeTotals[index]) || 0,
      }))
      .sort((a, b) => b.tai - a.tai || a.index - b.index);
  }

  const api = { roundDeltas, totals, toMoney, formatMoney, rank };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MJScore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
