(function () {
  'use strict';

  const Score = window.MJScore;
  const Store = window.MJStore;
  const I18n = window.MJI18n;
  const t = I18n.t;

  const WINDS = ['東', '南', '西', '北'];
  const MEDALS = ['🥇', '🥈', '🥉', '#4'];
  const HOLD_MS = 3000;

  let currentGame = null;
  let viewedResultsGame = null;
  let resultsFromHistory = false;
  let historyReturnScreen = 'setup';
  let setupErrorKey = null;

  const draft = {
    mode: 'tai',
    type: 'discard',
    winner: null,
    discarder: null,
    taiRaw: '0',
    amountRaw: '',
  };

  // DOM references
  const langToggleBtn = document.getElementById('lang-toggle');

  const screens = {
    setup: document.getElementById('setup'),
    game: document.getElementById('game'),
    results: document.getElementById('results'),
    history: document.getElementById('history'),
  };

  const setupForm = document.getElementById('setup-form');
  const setupError = document.getElementById('setup-error');
  const setupHistoryBtn = document.getElementById('setup-history-btn');
  const baseValueInput = document.getElementById('base-value-input');
  const taiValueInput = document.getElementById('tai-value-input');
  const startDealerSelect = document.getElementById('start-dealer-select');

  const seatEls = [0, 1, 2, 3].map((i) =>
    document.querySelector(`.seat-tile[data-seat="${i}"]`)
  );
  const gameRoundCount = document.getElementById('game-round-count');
  const gameTaiRate = document.getElementById('game-tai-rate');
  const dealerSelect = document.getElementById('dealer-select');
  const streakDecBtn = document.getElementById('streak-dec-btn');
  const streakIncBtn = document.getElementById('streak-inc-btn');
  const streakValueEl = document.getElementById('streak-value');
  const addRoundBtn = document.getElementById('add-round-btn');
  const undoRoundBtn = document.getElementById('undo-round-btn');
  const roundLogEl = document.getElementById('round-log');
  const roundLogEmptyEl = document.getElementById('round-log-empty');
  const endGameBtn = document.getElementById('end-game-btn');
  const endBtnHint = document.getElementById('end-btn-hint');

  const resultsTitle = document.getElementById('results-title');
  const resultsMeta = document.getElementById('results-meta');
  const resultsList = document.getElementById('results-list');
  const resultsHistoryBtn = document.getElementById('results-history-btn');
  const newGameBtn = document.getElementById('new-game-btn');

  const historyBackBtn = document.getElementById('history-back-btn');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historyList = document.getElementById('history-list');
  const historyEmpty = document.getElementById('history-empty');

  const roundDialog = document.getElementById('round-dialog');
  const sheetCloseBtn = document.getElementById('sheet-close-btn');
  const sheetCancelBtn = document.getElementById('sheet-cancel-btn');
  const sheetConfirmBtn = document.getElementById('sheet-confirm-btn');
  const winnerField = document.getElementById('winner-field');
  const winnerChips = document.getElementById('winner-chips');
  const discarderField = document.getElementById('discarder-field');
  const discarderChips = document.getElementById('discarder-chips');
  const taiField = document.getElementById('tai-field');
  const valueInputLabel = document.getElementById('value-input-label');
  const taiInputWrap = document.getElementById('tai-input-wrap');
  const amountInputWrap = document.getElementById('amount-input-wrap');
  const taiInput = document.getElementById('tai-input');
  const amountInput = document.getElementById('amount-input');
  const taiDecBtn = document.getElementById('tai-dec-btn');
  const taiIncBtn = document.getElementById('tai-inc-btn');
  const segButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const modeButtons = Array.from(document.querySelectorAll('.mode-btn'));
  const dealerBonusNote = document.getElementById('dealer-bonus-note');
  const roundPreview = document.getElementById('round-preview');
  const roundPreviewHint = document.getElementById('round-preview-hint');

  // Helpers
  function normalizeGame(g) {
    if (!g || typeof g !== 'object') return g;
    if (typeof g.base !== 'number' || !Number.isFinite(g.base) || g.base < 0) {
      g.base = 0;
    }
    if (!Number.isInteger(g.dealer) || g.dealer < 0 || g.dealer > 3) {
      g.dealer = 0;
    }
    if (!Number.isInteger(g.streak) || g.streak < 0 || g.streak > 99) {
      g.streak = 0;
    }
    return g;
  }

  function showScreen(name) {
    Object.keys(screens).forEach((key) => {
      screens[key].hidden = key !== name;
    });
  }

  function formatRate(value) {
    if (Number.isInteger(value)) {
      return `$${value}`;
    }
    const fixed = value.toFixed(2);
    if (Number(fixed) === value) {
      return `$${fixed}`;
    }
    return `$${value}`;
  }

  function formatTaiUnits(tai) {
    if (tai === 0) return t('taiUnits', { n: 0 });
    const sign = tai > 0 ? '+' : '\u2212';
    return t('taiUnits', { n: `${sign}${Math.abs(tai)}` });
  }

  function formatRounds(count) {
    return count === 1 ? t('roundsOne') : t('roundsMany', { n: count });
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const locale = I18n.getLang() === 'zh-Hant' ? 'zh-TW' : 'en-US';
    return d.toLocaleString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function moneyClass(n) {
    if (n > 0) return 'pos';
    if (n < 0) return 'neg';
    return 'zero';
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function parseDraftTai() {
    const trimmed = String(draft.taiRaw).trim();
    if (!/^\d+$/.test(trimmed)) return NaN;
    return Number(trimmed);
  }

  function parseDraftAmount() {
    const trimmed = String(draft.amountRaw).trim();
    if (!trimmed) return NaN;
    return Number(trimmed);
  }

  function evaluateDraft() {
    if (draft.mode === 'amount' && draft.type !== 'draw') {
      const amount = parseDraftAmount();
      try {
        const centsDeltas = Score.roundAmountDeltas({
          type: draft.type,
          winner: draft.winner,
          discarder: draft.discarder,
          amount,
        });
        return {
          ok: true,
          mode: 'amount',
          deltas: [0, 0, 0, 0],
          baseDeltas: [0, 0, 0, 0],
          centsDeltas,
          tai: 0,
          amount: Math.round(amount * 100) / 100,
        };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    const payload = {
      type: draft.type,
      winner: draft.winner,
      discarder: draft.discarder,
      tai: parseDraftTai(),
      dealer: currentGame ? currentGame.dealer : 0,
      streak: currentGame ? currentGame.streak : 0,
    };
    try {
      const res = Score.roundDeltas(payload);
      return {
        ok: true,
        mode: 'tai',
        deltas: res.tai,
        baseDeltas: res.base,
        centsDeltas: [0, 0, 0, 0],
        tai: payload.tai,
        amount: null,
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function populateStartDealerSelect() {
    const prev = startDealerSelect.value || '0';
    const defaults = I18n.defaultNames();
    startDealerSelect.textContent = '';
    for (let i = 0; i < 4; i++) {
      const input = setupForm.elements[`player${i}`];
      const typed = input ? input.value.trim() : '';
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${WINDS[i]} ${typed || defaults[i]}`;
      startDealerSelect.appendChild(opt);
    }
    startDealerSelect.value = prev;
  }

  // Translations
  function applyStaticTranslations() {
    const lang = I18n.getLang();
    document.documentElement.lang = lang === 'zh-Hant' ? 'zh-Hant' : 'en';
    document.title = t('appTitle');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });

    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });

    const names = I18n.defaultNames();
    for (let i = 0; i < 4; i++) {
      const input = setupForm.elements[`player${i}`];
      if (input) {
        input.placeholder = names[i];
        input.setAttribute('aria-label', t('playerNameAria', { seat: names[i] }));
      }
    }

    populateStartDealerSelect();

    langToggleBtn.textContent = t('langToggle');
    langToggleBtn.setAttribute('aria-label', t('langToggleAria'));
  }

  function applyLanguage() {
    applyStaticTranslations();
    updateSetupHistoryBadge();

    if (setupErrorKey) {
      setupError.textContent = t(setupErrorKey);
      setupError.hidden = false;
    }

    if (currentGame) {
      renderGame();
    }

    if (roundDialog.open) {
      renderSheet();
    }

    if (!screens.results.hidden && viewedResultsGame) {
      renderResults();
    }

    if (!screens.history.hidden) {
      renderHistory();
    }

    if (!holdActive) {
      endBtnHint.textContent = t('endHint');
    }
  }

  langToggleBtn.addEventListener('click', () => {
    I18n.setLang(I18n.getLang() === 'en' ? 'zh-Hant' : 'en');
    applyLanguage();
  });

  // Setup Screen
  for (let i = 0; i < 4; i++) {
    const input = setupForm.elements[`player${i}`];
    if (input) {
      input.addEventListener('input', populateStartDealerSelect);
    }
  }

  function updateSetupHistoryBadge() {
    const count = Store.loadHistory().length;
    setupHistoryBtn.textContent = count > 0 ? t('historyCount', { n: count }) : t('history');
  }

  function prefillSetup(players, taiValue, base) {
    for (let i = 0; i < 4; i++) {
      const input = setupForm.elements[`player${i}`];
      if (input) {
        input.value = players && players[i] ? players[i].name : '';
      }
    }
    if (typeof taiValue === 'number' && Number.isFinite(taiValue) && taiValue > 0) {
      taiValueInput.value = String(taiValue);
    }
    if (typeof base === 'number' && Number.isFinite(base) && base >= 0) {
      baseValueInput.value = String(base);
    } else {
      baseValueInput.value = '0';
    }
    startDealerSelect.value = '0';
    populateStartDealerSelect();
    setupErrorKey = null;
    setupError.hidden = true;
    setupError.textContent = '';
  }

  setupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawBase = baseValueInput.value.trim();
    const base = rawBase === '' ? 0 : Number(rawBase);

    if (!Number.isFinite(base) || base < 0) {
      setupErrorKey = 'errBase';
      setupError.textContent = t(setupErrorKey);
      setupError.hidden = false;
      baseValueInput.focus();
      return;
    }

    const rawVal = taiValueInput.value.trim();
    const taiValue = Number(rawVal);

    if (!rawVal || !Number.isFinite(taiValue) || taiValue <= 0) {
      setupErrorKey = 'errTaiValue';
      setupError.textContent = t(setupErrorKey);
      setupError.hidden = false;
      taiValueInput.focus();
      return;
    }

    setupErrorKey = null;
    setupError.hidden = true;
    setupError.textContent = '';

    const defaults = I18n.defaultNames();
    const players = [0, 1, 2, 3].map((i) => {
      const rawName = setupForm.elements[`player${i}`].value.trim();
      return { name: rawName || defaults[i] };
    });

    const startDealer = Number(startDealerSelect.value);

    currentGame = {
      id: makeId(),
      startedAt: new Date().toISOString(),
      endedAt: null,
      base,
      taiValue,
      dealer: Number.isInteger(startDealer) && startDealer >= 0 && startDealer <= 3 ? startDealer : 0,
      streak: 0,
      players,
      rounds: [],
    };

    Store.saveCurrent(currentGame);
    renderGame();
    showScreen('game');
  });

  setupHistoryBtn.addEventListener('click', () => {
    historyReturnScreen = 'setup';
    renderHistory();
    showScreen('history');
  });

  // Game Screen
  function renderGame() {
    if (!currentGame) return;

    const taiTot = Score.totals(currentGame.rounds);
    const baseTot = Score.baseTotals(currentGame.rounds);
    const centsTot = Score.centsTotals(currentGame.rounds);

    for (let i = 0; i < 4; i++) {
      const seatEl = seatEls[i];
      const nameEl = seatEl.querySelector('[data-role="name"]');
      const pnlEl = seatEl.querySelector('[data-role="pnl"]');
      const taiEl = seatEl.querySelector('[data-role="tai"]');
      const dealerEl = seatEl.querySelector('[data-role="dealer"]');

      const money = Score.toMoney(
        taiTot[i],
        currentGame.taiValue,
        baseTot[i],
        currentGame.base,
        centsTot[i]
      );
      nameEl.textContent = currentGame.players[i].name;
      pnlEl.textContent = Score.formatMoney(money);
      pnlEl.className = `seat-pnl ${moneyClass(money)}`;
      taiEl.textContent = formatTaiUnits(taiTot[i]);

      if (i === currentGame.dealer) {
        seatEl.classList.add('is-dealer');
        dealerEl.hidden = false;
        dealerEl.textContent = currentGame.streak > 0
          ? `${t('dealerBadge')} ${t('streakShort', { n: currentGame.streak })}`
          : t('dealerBadge');
      } else {
        seatEl.classList.remove('is-dealer');
        dealerEl.hidden = true;
        dealerEl.textContent = '';
      }
    }

    const roundCount = currentGame.rounds.length;
    gameRoundCount.textContent = t('round', { n: roundCount });
    gameTaiRate.textContent = t('rate', {
      b: formatRate(currentGame.base),
      v: formatRate(currentGame.taiValue),
    });

    dealerSelect.textContent = '';
    for (let i = 0; i < 4; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${WINDS[i]} ${currentGame.players[i].name}`;
      dealerSelect.appendChild(opt);
    }
    dealerSelect.value = String(currentGame.dealer);

    streakValueEl.textContent = String(currentGame.streak);
    streakDecBtn.disabled = currentGame.streak <= 0;
    streakIncBtn.disabled = currentGame.streak >= 99;

    undoRoundBtn.disabled = roundCount === 0;
    renderRoundLog();
  }

  dealerSelect.addEventListener('change', () => {
    if (!currentGame) return;
    const next = Number(dealerSelect.value);
    if (Number.isInteger(next) && next >= 0 && next <= 3) {
      currentGame.dealer = next;
      Store.saveCurrent(currentGame);
      renderGame();
    }
  });

  function stepStreak(delta) {
    if (!currentGame) return;
    const next = Math.max(0, Math.min(99, currentGame.streak + delta));
    if (next === currentGame.streak) return;
    currentGame.streak = next;
    Store.saveCurrent(currentGame);
    renderGame();
  }

  streakDecBtn.addEventListener('click', () => stepStreak(-1));
  streakIncBtn.addEventListener('click', () => stepStreak(1));

  function renderRoundLog() {
    roundLogEl.textContent = '';
    const rounds = currentGame.rounds;
    roundLogEmptyEl.hidden = rounds.length > 0;

    for (let idx = rounds.length - 1; idx >= 0; idx--) {
      const round = rounds[idx];
      const li = document.createElement('li');
      li.className = 'round-item';

      const summary = document.createElement('div');
      summary.className = 'round-summary';
      const roundNum = idx + 1;

      if (round.type === 'draw') {
        summary.textContent = t('logDraw', { n: roundNum });
      } else if (round.mode === 'amount') {
        const winnerName = currentGame.players[round.winner].name;
        const amtStr = formatRate(round.amount);
        if (round.type === 'selfdraw') {
          summary.textContent = t('logSelfdrawAmount', {
            n: roundNum,
            winner: winnerName,
            amount: amtStr,
          });
        } else {
          const discarderName = currentGame.players[round.discarder].name;
          summary.textContent = t('logDiscardAmount', {
            n: roundNum,
            winner: winnerName,
            discarder: discarderName,
            amount: amtStr,
          });
        }
      } else if (round.type === 'selfdraw') {
        const winnerName = currentGame.players[round.winner].name;
        summary.textContent = t('logSelfdraw', {
          n: roundNum,
          winner: winnerName,
          tai: round.tai,
        });
      } else {
        const winnerName = currentGame.players[round.winner].name;
        const discarderName = currentGame.players[round.discarder].name;
        summary.textContent = t('logDiscard', {
          n: roundNum,
          winner: winnerName,
          discarder: discarderName,
          tai: round.tai,
        });
      }

      li.appendChild(summary);

      if (Number.isInteger(round.dealer) && round.dealer >= 0 && round.dealer <= 3) {
        const dealerLine = document.createElement('div');
        dealerLine.className = 'round-dealer';
        dealerLine.textContent = t('logDealer', {
          name: currentGame.players[round.dealer].name,
          n: round.streak || 0,
        });
        li.appendChild(dealerLine);
      }

      const deltasWrap = document.createElement('div');
      deltasWrap.className = 'round-deltas';
      const baseDeltas = Array.isArray(round.baseDeltas) ? round.baseDeltas : [0, 0, 0, 0];
      const centsDeltas = Array.isArray(round.centsDeltas) ? round.centsDeltas : [0, 0, 0, 0];

      if (round.type === 'draw') {
        const pill = document.createElement('span');
        pill.className = 'delta-pill zero';
        pill.textContent = t('logDrawAll');
        deltasWrap.appendChild(pill);
      } else {
        for (let i = 0; i < 4; i++) {
          const d = round.deltas[i];
          const b = baseDeltas[i] || 0;
          const c = centsDeltas[i] || 0;
          if (d === 0 && b === 0 && c === 0) continue;
          const money = Score.toMoney(d, currentGame.taiValue, b, currentGame.base, c);
          const pill = document.createElement('span');
          pill.className = `delta-pill ${moneyClass(money)}`;
          pill.textContent = `${currentGame.players[i].name} ${Score.formatMoney(money)}`;
          deltasWrap.appendChild(pill);
        }
      }

      li.appendChild(deltasWrap);
      roundLogEl.appendChild(li);
    }
  }

  undoRoundBtn.addEventListener('click', () => {
    if (!currentGame || currentGame.rounds.length === 0) return;
    const popped = currentGame.rounds.pop();
    if (popped && Number.isInteger(popped.dealer) && popped.dealer >= 0 && popped.dealer <= 3) {
      currentGame.dealer = popped.dealer;
      currentGame.streak = Number.isInteger(popped.streak) && popped.streak >= 0 && popped.streak <= 99
        ? popped.streak
        : 0;
    }
    Store.saveCurrent(currentGame);
    renderGame();
  });

  // Round Entry Bottom Sheet
  function openRoundDialog() {
    if (!currentGame) return;
    draft.mode = 'tai';
    draft.type = 'discard';
    draft.winner = null;
    draft.discarder = null;
    draft.taiRaw = '0';
    draft.amountRaw = '';
    taiInput.value = '0';
    amountInput.value = '';
    renderSheet();
    roundDialog.showModal();
  }

  function closeRoundDialog() {
    if (roundDialog.open) {
      roundDialog.close();
    }
  }

  function buildSeatChips(container, selectedIndex, disabledIndex, onSelect) {
    container.textContent = '';
    for (let i = 0; i < 4; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      if (selectedIndex === i) btn.classList.add('is-selected');
      if (disabledIndex === i) btn.disabled = true;

      const wind = document.createElement('span');
      wind.className = 'wind-badge';
      wind.textContent = WINDS[i];

      const name = document.createElement('span');
      name.className = 'chip-name';
      name.textContent = currentGame.players[i].name;

      btn.appendChild(wind);
      btn.appendChild(name);
      btn.addEventListener('click', () => onSelect(i));
      container.appendChild(btn);
    }
  }

  function renderSheet() {
    const isDraw = draft.type === 'draw';
    const isDiscard = draft.type === 'discard';
    const isAmount = draft.mode === 'amount';

    segButtons.forEach((btn) => {
      const active = btn.dataset.type === draft.type;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === draft.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    winnerField.hidden = isDraw;
    discarderField.hidden = !isDiscard;
    taiField.hidden = isDraw;

    taiInputWrap.hidden = isAmount;
    amountInputWrap.hidden = !isAmount;
    valueInputLabel.textContent = isAmount ? t('amountPerPayer') : t('taiWon');
    valueInputLabel.setAttribute('for', isAmount ? 'amount-input' : 'tai-input');

    if (!isDraw) {
      buildSeatChips(winnerChips, draft.winner, null, (idx) => {
        draft.winner = idx;
        if (draft.discarder === idx) {
          draft.discarder = null;
        }
        renderSheet();
      });
    }

    if (isDiscard) {
      buildSeatChips(discarderChips, draft.discarder, draft.winner, (idx) => {
        draft.discarder = idx;
        renderSheet();
      });
    }

    if (isAmount && !isDraw) {
      dealerBonusNote.textContent = t('amountNoBonus');
    } else {
      dealerBonusNote.textContent = t('dealerBonus', {
        name: currentGame.players[currentGame.dealer].name,
        n: currentGame.streak,
        b: Score.dealerBonus(currentGame.streak),
      });
    }

    const result = evaluateDraft();
    sheetConfirmBtn.disabled = !result.ok;

    roundPreview.textContent = '';
    if (result.ok) {
      roundPreview.hidden = false;
      roundPreviewHint.hidden = true;
      for (let i = 0; i < 4; i++) {
        const money = Score.toMoney(
          result.deltas[i],
          currentGame.taiValue,
          result.baseDeltas[i],
          currentGame.base,
          result.centsDeltas[i]
        );
        const cell = document.createElement('div');
        cell.className = 'preview-cell';

        const pName = document.createElement('span');
        pName.className = 'preview-name';
        pName.textContent = currentGame.players[i].name;

        const pAmt = document.createElement('span');
        pAmt.className = `preview-amount ${moneyClass(money)}`;
        pAmt.textContent = Score.formatMoney(money);

        cell.appendChild(pName);
        cell.appendChild(pAmt);
        roundPreview.appendChild(cell);
      }
    } else {
      roundPreview.hidden = true;
      roundPreviewHint.hidden = false;
      if (draft.winner === null) {
        roundPreviewHint.textContent = t('hintWinner');
      } else if (isDiscard && draft.discarder === null) {
        roundPreviewHint.textContent = t('hintDiscarder');
      } else {
        roundPreviewHint.textContent = isAmount ? t('hintAmount') : t('hintTai');
      }
    }
  }

  addRoundBtn.addEventListener('click', openRoundDialog);
  sheetCloseBtn.addEventListener('click', closeRoundDialog);
  sheetCancelBtn.addEventListener('click', closeRoundDialog);

  roundDialog.addEventListener('click', (e) => {
    if (e.target === roundDialog) {
      closeRoundDialog();
    }
  });

  segButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.type = btn.dataset.type;
      if (draft.type !== 'discard') {
        draft.discarder = null;
      }
      renderSheet();
    });
  });

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.mode = btn.dataset.mode;
      renderSheet();
      if (draft.mode === 'amount') {
        amountInput.focus();
      }
    });
  });

  function stepTai(delta) {
    const parsed = parseDraftTai();
    const base = Number.isInteger(parsed) ? parsed : 0;
    const next = Math.max(0, Math.min(99, base + delta));
    draft.taiRaw = String(next);
    taiInput.value = draft.taiRaw;
    renderSheet();
  }

  taiDecBtn.addEventListener('click', () => stepTai(-1));
  taiIncBtn.addEventListener('click', () => stepTai(1));

  taiInput.addEventListener('input', () => {
    draft.taiRaw = taiInput.value;
    renderSheet();
  });

  amountInput.addEventListener('input', () => {
    draft.amountRaw = amountInput.value;
    renderSheet();
  });

  sheetConfirmBtn.addEventListener('click', () => {
    if (!currentGame) return;
    const result = evaluateDraft();
    if (!result.ok) return;

    const isDraw = draft.type === 'draw';
    const roundRecord = {
      mode: isDraw ? 'tai' : result.mode,
      type: draft.type,
      winner: isDraw ? null : draft.winner,
      discarder: draft.type === 'discard' ? draft.discarder : null,
      tai: isDraw || result.mode === 'amount' ? 0 : result.tai,
      amount: isDraw || result.mode !== 'amount' ? null : result.amount,
      dealer: currentGame.dealer,
      streak: currentGame.streak,
      deltas: result.deltas,
      baseDeltas: result.baseDeltas,
      centsDeltas: result.centsDeltas,
      at: new Date().toISOString(),
    };

    currentGame.rounds.push(roundRecord);
    Object.assign(
      currentGame,
      Score.nextDealer({
        dealer: currentGame.dealer,
        streak: currentGame.streak,
        type: draft.type,
        winner: isDraw ? null : draft.winner,
      })
    );
    Store.saveCurrent(currentGame);
    renderGame();
    closeRoundDialog();
  });

  // Hold-to-END (3 seconds)
  let holdRafId = null;
  let holdStartTime = 0;
  let holdActive = false;

  function setHoldProgress(p) {
    endGameBtn.style.setProperty('--p', String(Math.max(0, Math.min(1, p))));
  }

  function cancelHold() {
    if (!holdActive && holdRafId === null) return;
    holdActive = false;
    if (holdRafId !== null) {
      cancelAnimationFrame(holdRafId);
      holdRafId = null;
    }
    setHoldProgress(0);
    endBtnHint.textContent = t('endHint');
  }

  function finishGame() {
    cancelHold();
    if (!currentGame) return;
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(60);
    }
    const archived = Store.archive(currentGame);
    currentGame = null;
    showResults(archived, false);
  }

  function tickHold(now) {
    if (!holdActive) return;
    const elapsed = now - holdStartTime;
    const p = elapsed / HOLD_MS;
    if (p >= 1) {
      setHoldProgress(1);
      finishGame();
      return;
    }
    setHoldProgress(p);
    const remaining = Math.max(0.1, (HOLD_MS - elapsed) / 1000).toFixed(1);
    endBtnHint.textContent = t('endHolding', { s: remaining });
    holdRafId = requestAnimationFrame(tickHold);
  }

  function startHold() {
    if (holdActive || !currentGame) return;
    holdActive = true;
    holdStartTime = performance.now();
    holdRafId = requestAnimationFrame(tickHold);
  }

  endGameBtn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      endGameBtn.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
    startHold();
  });

  endGameBtn.addEventListener('pointerup', cancelHold);
  endGameBtn.addEventListener('pointercancel', cancelHold);
  endGameBtn.addEventListener('lostpointercapture', cancelHold);

  endGameBtn.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  });

  endGameBtn.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      cancelHold();
    }
  });

  endGameBtn.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  window.addEventListener('blur', cancelHold);

  // Results Screen
  function renderResults() {
    const game = normalizeGame(viewedResultsGame);
    if (!game) return;

    resultsTitle.textContent = resultsFromHistory ? t('gameResults') : t('finalResults');

    const roundCount = game.rounds.length;
    const dateStr = formatDate(game.endedAt || game.startedAt);
    resultsMeta.textContent = t('resultsMeta', {
      date: dateStr,
      rounds: formatRounds(roundCount),
      b: formatRate(game.base),
      v: formatRate(game.taiValue),
    });

    const taiTot = Score.totals(game.rounds);
    const baseTot = Score.baseTotals(game.rounds);
    const centsTot = Score.centsTotals(game.rounds);
    const moneyArr = [0, 1, 2, 3].map((i) =>
      Score.toMoney(taiTot[i], game.taiValue, baseTot[i], game.base, centsTot[i])
    );
    const ranked = Score.rank(game.players, moneyArr);
    const seatNames = I18n.defaultNames();

    resultsList.textContent = '';
    ranked.forEach((entry, rankIdx) => {
      const li = document.createElement('li');
      li.className = 'result-row';

      const left = document.createElement('div');
      left.className = 'result-left';

      const medal = document.createElement('span');
      medal.className = 'result-rank';
      medal.textContent = MEDALS[rankIdx] || `#${rankIdx + 1}`;

      const playerBox = document.createElement('div');
      playerBox.className = 'result-player';

      const nameEl = document.createElement('div');
      nameEl.className = 'result-name';
      nameEl.textContent = entry.name;

      const seatTag = document.createElement('div');
      seatTag.className = 'result-seat-tag';
      seatTag.textContent = t('seatTag', {
        wind: WINDS[entry.index],
        seat: seatNames[entry.index],
      });

      playerBox.appendChild(nameEl);
      playerBox.appendChild(seatTag);
      left.appendChild(medal);
      left.appendChild(playerBox);

      const right = document.createElement('div');
      right.className = 'result-right';

      const money = entry.value;
      const moneyEl = document.createElement('div');
      moneyEl.className = `result-money ${moneyClass(money)}`;
      moneyEl.textContent = Score.formatMoney(money);

      const taiEl = document.createElement('div');
      taiEl.className = 'result-tai';
      taiEl.textContent = formatTaiUnits(taiTot[entry.index]);

      right.appendChild(moneyEl);
      right.appendChild(taiEl);

      li.appendChild(left);
      li.appendChild(right);
      resultsList.appendChild(li);
    });
  }

  function showResults(game, fromHistory) {
    viewedResultsGame = normalizeGame(game);
    resultsFromHistory = Boolean(fromHistory);
    renderResults();
    showScreen('results');
  }

  newGameBtn.addEventListener('click', () => {
    if (viewedResultsGame) {
      prefillSetup(viewedResultsGame.players, viewedResultsGame.taiValue, viewedResultsGame.base);
    }
    updateSetupHistoryBadge();
    showScreen('setup');
  });

  resultsHistoryBtn.addEventListener('click', () => {
    historyReturnScreen = 'results';
    renderHistory();
    showScreen('history');
  });

  // History Screen
  function renderHistory() {
    const games = Store.loadHistory();
    historyList.textContent = '';
    historyEmpty.hidden = games.length > 0;
    clearHistoryBtn.disabled = games.length === 0;

    games.forEach((rawGame) => {
      const game = normalizeGame(rawGame);
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-card';

      const top = document.createElement('div');
      top.className = 'history-top';

      const dateSpan = document.createElement('span');
      dateSpan.textContent = formatDate(game.endedAt || game.startedAt);

      const metaSpan = document.createElement('span');
      const rCount = game.rounds.length;
      metaSpan.textContent = t('historyMeta', {
        rounds: formatRounds(rCount),
        rate: t('perTai', { b: formatRate(game.base), v: formatRate(game.taiValue) }),
      });

      top.appendChild(dateSpan);
      top.appendChild(metaSpan);

      const taiTot = Score.totals(game.rounds);
      const baseTot = Score.baseTotals(game.rounds);
      const centsTot = Score.centsTotals(game.rounds);
      const moneyArr = [0, 1, 2, 3].map((i) =>
        Score.toMoney(taiTot[i], game.taiValue, baseTot[i], game.base, centsTot[i])
      );
      const ranked = Score.rank(game.players, moneyArr);
      const leader = ranked[0];

      const winnerRow = document.createElement('div');
      winnerRow.className = 'history-winner';

      if (leader.value === 0) {
        winnerRow.textContent = t('allTied');
      } else {
        const prefix = document.createElement('span');
        prefix.textContent = `🥇 ${leader.name} `;
        const amt = document.createElement('span');
        amt.className = moneyClass(leader.value);
        amt.textContent = Score.formatMoney(leader.value);
        winnerRow.appendChild(prefix);
        winnerRow.appendChild(amt);
      }

      btn.appendChild(top);
      btn.appendChild(winnerRow);
      btn.addEventListener('click', () => {
        showResults(game, true);
      });

      li.appendChild(btn);
      historyList.appendChild(li);
    });
  }

  historyBackBtn.addEventListener('click', () => {
    if (historyReturnScreen === 'results' && viewedResultsGame) {
      renderResults();
      showScreen('results');
    } else {
      updateSetupHistoryBadge();
      showScreen('setup');
    }
  });

  clearHistoryBtn.addEventListener('click', () => {
    if (Store.loadHistory().length === 0) return;
    if (window.confirm(t('confirmClear'))) {
      Store.clearHistory();
      renderHistory();
      updateSetupHistoryBadge();
    }
  });

  // Init
  function init() {
    applyStaticTranslations();
    updateSetupHistoryBadge();
    const saved = Store.loadCurrent();
    if (saved) {
      currentGame = normalizeGame(saved);
      renderGame();
      showScreen('game');
    } else {
      showScreen('setup');
    }
  }

  init();
})();
