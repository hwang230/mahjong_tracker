(function (root) {
  'use strict';

  const CURRENT_KEY = 'mjt.current';
  const HISTORY_KEY = 'mjt.history';

  function isValidGame(obj) {
    return Boolean(
      obj &&
      typeof obj === 'object' &&
      Array.isArray(obj.players) &&
      obj.players.length === 4 &&
      Array.isArray(obj.rounds) &&
      typeof obj.taiValue === 'number' &&
      Number.isFinite(obj.taiValue) &&
      obj.taiValue > 0
    );
  }

  function loadCurrent() {
    try {
      const raw = root.localStorage.getItem(CURRENT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return isValidGame(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveCurrent(game) {
    try {
      root.localStorage.setItem(CURRENT_KEY, JSON.stringify(game));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  function clearCurrent() {
    try {
      root.localStorage.removeItem(CURRENT_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function loadHistory() {
    try {
      const raw = root.localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidGame);
    } catch {
      return [];
    }
  }

  function archive(game) {
    const finished = Object.assign({}, game, {
      endedAt: new Date().toISOString(),
    });
    const history = loadHistory();
    history.unshift(finished);
    try {
      root.localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
    clearCurrent();
    return finished;
  }

  function clearHistory() {
    try {
      root.localStorage.removeItem(HISTORY_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  const api = {
    CURRENT_KEY,
    HISTORY_KEY,
    loadCurrent,
    saveCurrent,
    clearCurrent,
    loadHistory,
    archive,
    clearHistory,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MJStore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
