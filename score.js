(function (root) {
  'use strict';

  const VALID_TYPES = new Set(['discard', 'selfdraw', 'draw']);

  function isSeatIndex(n) {
    return Number.isInteger(n) && n >= 0 && n <= 3;
  }

  function dealerBonus(streak = 0) {
    return 1 + streak * 2;
  }

  function roundDeltas({ type, winner, discarder, tai, dealer, streak } = {}) {
    if (!VALID_TYPES.has(type)) {
      throw new Error(`Invalid round type: ${type}`);
    }

    if (type === 'draw') {
      return { tai: [0, 0, 0, 0], base: [0, 0, 0, 0] };
    }

    if (!isSeatIndex(winner)) {
      throw new Error(`Invalid winner seat index: ${winner}`);
    }

    if (!Number.isInteger(tai) || tai < 0 || tai > 99) {
      throw new Error(`TAI must be an integer between 0 and 99, got: ${tai}`);
    }

    const hasDealer = dealer !== null && dealer !== undefined;
    let bonus = 0;
    if (hasDealer) {
      if (!isSeatIndex(dealer)) {
        throw new Error(`Invalid dealer seat index: ${dealer}`);
      }
      const safeStreak = streak === undefined || streak === null ? 0 : streak;
      if (!Number.isInteger(safeStreak) || safeStreak < 0 || safeStreak > 99) {
        throw new Error(`Streak must be an integer between 0 and 99, got: ${safeStreak}`);
      }
      bonus = dealerBonus(safeStreak);
    }

    const taiDeltas = [0, 0, 0, 0];
    const baseDeltas = [0, 0, 0, 0];

    if (type === 'discard') {
      if (!isSeatIndex(discarder)) {
        throw new Error(`Invalid discarder seat index: ${discarder}`);
      }
      if (discarder === winner) {
        throw new Error('Discarder cannot be the same player as winner');
      }
      const totalTai = tai + (hasDealer && (dealer === winner || dealer === discarder) ? bonus : 0);
      taiDeltas[winner] += totalTai;
      taiDeltas[discarder] -= totalTai;
      baseDeltas[winner] += 1;
      baseDeltas[discarder] -= 1;
      return { tai: taiDeltas, base: baseDeltas };
    }

    // selfdraw
    for (let p = 0; p < 4; p++) {
      if (p === winner) continue;
      const totalTai = tai + (hasDealer && (dealer === winner || dealer === p) ? bonus : 0);
      taiDeltas[p] -= totalTai;
      taiDeltas[winner] += totalTai;
      baseDeltas[p] -= 1;
      baseDeltas[winner] += 1;
    }
    return { tai: taiDeltas, base: baseDeltas };
  }

  function roundAmountDeltas({ type, winner, discarder, amount } = {}) {
    if (!VALID_TYPES.has(type)) {
      throw new Error(`Invalid round type: ${type}`);
    }

    if (type === 'draw') {
      return [0, 0, 0, 0];
    }

    if (!isSeatIndex(winner)) {
      throw new Error(`Invalid winner seat index: ${winner}`);
    }

    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      throw new Error(`Amount must be a number greater than 0, got: ${amount}`);
    }

    const cents = Math.round(amount * 100);
    if (cents <= 0) {
      throw new Error(`Amount must be at least $0.01, got: ${amount}`);
    }

    const centsDeltas = [0, 0, 0, 0];

    if (type === 'discard') {
      if (!isSeatIndex(discarder)) {
        throw new Error(`Invalid discarder seat index: ${discarder}`);
      }
      if (discarder === winner) {
        throw new Error('Discarder cannot be the same player as winner');
      }
      centsDeltas[winner] = cents;
      centsDeltas[discarder] = -cents;
      return centsDeltas;
    }

    // selfdraw
    for (let p = 0; p < 4; p++) {
      if (p === winner) continue;
      centsDeltas[p] = -cents;
      centsDeltas[winner] += cents;
    }
    return centsDeltas;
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

  function baseTotals(rounds) {
    const sum = [0, 0, 0, 0];
    if (!Array.isArray(rounds)) return sum;
    for (const round of rounds) {
      if (!round || !Array.isArray(round.baseDeltas)) continue;
      for (let i = 0; i < 4; i++) {
        sum[i] += Number(round.baseDeltas[i]) || 0;
      }
    }
    return sum;
  }

  function centsTotals(rounds) {
    const sum = [0, 0, 0, 0];
    if (!Array.isArray(rounds)) return sum;
    for (const round of rounds) {
      if (!round || !Array.isArray(round.centsDeltas)) continue;
      for (let i = 0; i < 4; i++) {
        sum[i] += Number(round.centsDeltas[i]) || 0;
      }
    }
    return sum;
  }

  function toMoney(taiUnits, value, baseUnits = 0, base = 0, centsUnits = 0) {
    const amount = Math.round((taiUnits * value + baseUnits * base) * 100 + centsUnits) / 100;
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

  function nextDealer({ dealer, streak, type, winner } = {}) {
    const curDealer = isSeatIndex(dealer) ? dealer : 0;
    const curStreak = Number.isInteger(streak) && streak >= 0 ? streak : 0;
    if (type === 'draw' || winner === curDealer) {
      return { dealer: curDealer, streak: Math.min(99, curStreak + 1) };
    }
    return { dealer: (curDealer + 1) % 4, streak: 0 };
  }

  function rank(players, values) {
    const safeValues = Array.isArray(values) ? values : [0, 0, 0, 0];
    return players
      .map((player, index) => ({
        index,
        name: player && typeof player.name === 'string' ? player.name : `Player ${index + 1}`,
        value: Number(safeValues[index]) || 0,
      }))
      .sort((a, b) => b.value - a.value || a.index - b.index);
  }

  const api = {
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
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MJScore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
