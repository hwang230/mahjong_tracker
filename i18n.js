(function (root) {
  'use strict';

  const LANG_KEY = 'mjt.lang';
  const LANGS = ['en', 'zh-Hant'];

  const DICT = {
    en: {
      appTitle: 'Mahjong Tracker',
      subtitle: '4-Player TAI & P&L',
      langToggle: '繁中',
      langToggleAria: 'Switch language',
      history: 'History',
      historyCount: 'History ({n})',
      players: 'Players',
      baseValue: 'Base ($)',
      taiValue: 'Value of 1 TAI ($)',
      startDealer: 'Starting dealer',
      start: 'Start Table',
      errBase: 'Enter a base of 0 or more.',
      errTaiValue: 'Enter a TAI value greater than 0.',
      defaultNames: ['East', 'South', 'West', 'North'],
      playerNameAria: '{seat} player name',
      tableAria: 'Mahjong table',
      gameAria: 'Active game',
      round: 'Round {n}',
      rate: 'Base {b} \u00b7 1 TAI = {v}',
      dealer: 'Dealer',
      dealerBadge: 'Dealer',
      streak: 'Wins in a row',
      streakShort: '\u00d7{n}',
      streakDecAria: 'Decrease streak',
      streakIncAria: 'Increase streak',
      dealerBonus: 'Dealer {name} \u00b7 streak {n} \u00b7 +{b} TAI when dealer involved',
      logDealer: 'Dealer {name} \u00d7{n}',
      taiUnits: '{n} TAI',
      addRound: '+ Round',
      roundLog: 'Round Log',
      undo: 'Undo last',
      logEmpty: 'No rounds played yet. Tap + Round to log one.',
      endLabel: 'END',
      endHint: 'Hold 3s to end',
      endHolding: 'Keep holding {s}s',
      logDraw: 'R{n} \u00b7 Draw',
      logSelfdraw: 'R{n} \u00b7 {winner} self-draw {tai} TAI',
      logDiscard: 'R{n} \u00b7 {winner} off {discarder} \u00b7 {tai} TAI',
      logSelfdrawAmount: 'R{n} \u00b7 {winner} self-draw {amount}',
      logDiscardAmount: 'R{n} \u00b7 {winner} off {discarder} \u00b7 {amount}',
      logDrawAll: '$0 all',
      sheetTitle: 'Log Round',
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
      winner: 'Winner',
      winType: 'Win Type',
      typeDiscard: 'Discard',
      typeSelfdraw: 'Self-draw',
      typeDraw: 'Draw',
      discarder: 'Discarder',
      inputMode: 'Input Mode',
      modeTai: 'TAI',
      modeAmount: '$ Value',
      taiWon: 'TAI Won',
      amountPerPayer: 'Amount per Payer ($)',
      amountNoBonus: 'Direct amount per payer \u00b7 base & dealer bonus not added',
      taiDecAria: 'Decrease TAI',
      taiIncAria: 'Increase TAI',
      preview: 'Round Preview',
      hintWinner: 'Select the winner to preview payouts.',
      hintDiscarder: 'Select who discarded the winning tile.',
      hintTai: 'Enter a whole number of TAI from 1 to 99.',
      hintAmount: 'Enter an amount greater than 0.',
      finalResults: 'Final Results',
      gameResults: 'Game Results',
      roundsOne: '1 round',
      roundsMany: '{n} rounds',
      resultsMeta: '{date} \u00b7 {rounds} \u00b7 Base {b} \u00b7 1 TAI = {v}',
      seatTag: '{wind} {seat}',
      newGame: 'New Game',
      back: 'Back',
      clearHistory: 'Clear history',
      historyEmpty: 'No finished games saved yet.',
      confirmClear: 'Clear all saved game history?',
      perTai: 'Base {b} \u00b7 {v}/TAI',
      historyMeta: '{rounds} \u00b7 {rate}',
      allTied: 'All tied \u00b7 $0',
    },
    'zh-Hant': {
      appTitle: '麻將計分器',
      subtitle: '四人台數輸贏計算',
      langToggle: 'EN',
      langToggleAria: '切換語言',
      history: '紀錄',
      historyCount: '紀錄 ({n})',
      players: '玩家',
      baseValue: '底 ($)',
      taiValue: '每台金額 ($)',
      startDealer: '起始莊家',
      start: '開桌',
      errBase: '請輸入 0 或以上的底。',
      errTaiValue: '請輸入大於 0 的每台金額。',
      defaultNames: ['東家', '南家', '西家', '北家'],
      playerNameAria: '{seat}名稱',
      tableAria: '麻將桌',
      gameAria: '牌局進行中',
      round: '第 {n} 局',
      rate: '底 {b} \u00b7 1 台 = {v}',
      dealer: '莊家',
      dealerBadge: '莊',
      streak: '連莊',
      streakShort: '連{n}',
      streakDecAria: '減少連莊',
      streakIncAria: '增加連莊',
      dealerBonus: '莊家 {name} \u00b7 連{n} \u00b7 莊家相關 +{b} 台',
      logDealer: '莊 {name} 連{n}',
      taiUnits: '{n} 台',
      addRound: '+ 新增一局',
      roundLog: '牌局紀錄',
      undo: '復原上一局',
      logEmpty: '尚未有牌局，點「+ 新增一局」開始記錄。',
      endLabel: '結束',
      endHint: '按住 3 秒結束',
      endHolding: '繼續按住 {s} 秒',
      logDraw: '第{n}局 \u00b7 流局',
      logSelfdraw: '第{n}局 \u00b7 {winner} 自摸 {tai} 台',
      logDiscard: '第{n}局 \u00b7 {winner} 胡 {discarder} 放槍 \u00b7 {tai} 台',
      logSelfdrawAmount: '第{n}局 \u00b7 {winner} 自摸 {amount}',
      logDiscardAmount: '第{n}局 \u00b7 {winner} 胡 {discarder} 放槍 \u00b7 {amount}',
      logDrawAll: '全員 $0',
      sheetTitle: '記錄一局',
      close: '關閉',
      cancel: '取消',
      confirm: '確認',
      winner: '胡牌者',
      winType: '胡牌方式',
      typeDiscard: '放槍',
      typeSelfdraw: '自摸',
      typeDraw: '流局',
      discarder: '放槍者',
      inputMode: '輸入方式',
      modeTai: '台數',
      modeAmount: '金額 ($)',
      taiWon: '台數',
      amountPerPayer: '每人支付金額 ($)',
      amountNoBonus: '每人實付金額 \u00b7 不另加底與莊家台',
      taiDecAria: '減少台數',
      taiIncAria: '增加台數',
      preview: '本局預覽',
      hintWinner: '請選擇胡牌者以預覽輸贏。',
      hintDiscarder: '請選擇放槍者。',
      hintTai: '請輸入 1 至 99 的整數台數。',
      hintAmount: '請輸入大於 0 的金額。',
      finalResults: '最終結果',
      gameResults: '牌局結果',
      roundsOne: '1 局',
      roundsMany: '{n} 局',
      resultsMeta: '{date} \u00b7 {rounds} \u00b7 底 {b} \u00b7 1 台 = {v}',
      seatTag: '{seat}',
      newGame: '新遊戲',
      back: '返回',
      clearHistory: '清除紀錄',
      historyEmpty: '尚無已完成的牌局。',
      confirmClear: '確定要清除所有牌局紀錄嗎？',
      perTai: '底 {b} \u00b7 {v}/台',
      historyMeta: '{rounds} \u00b7 {rate}',
      allTied: '平手 \u00b7 $0',
    },
  };

  function isValidLang(lang) {
    return LANGS.indexOf(lang) !== -1;
  }

  function detect() {
    try {
      if (typeof root.localStorage !== 'undefined' && root.localStorage) {
        const saved = root.localStorage.getItem(LANG_KEY);
        if (isValidLang(saved)) return saved;
      }
    } catch {
      // Ignore storage access errors
    }

    try {
      if (typeof root.navigator !== 'undefined' && root.navigator) {
        const list = Array.isArray(root.navigator.languages) && root.navigator.languages.length > 0
          ? root.navigator.languages
          : (typeof root.navigator.language === 'string' ? [root.navigator.language] : []);
        for (const entry of list) {
          if (typeof entry === 'string' && entry.toLowerCase().startsWith('zh')) {
            return 'zh-Hant';
          }
        }
      }
    } catch {
      // Ignore navigator errors
    }

    return 'en';
  }

  let currentLang = detect();

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    if (!isValidLang(lang)) return currentLang;
    currentLang = lang;
    try {
      if (typeof root.localStorage !== 'undefined' && root.localStorage) {
        root.localStorage.setItem(LANG_KEY, lang);
      }
    } catch {
      // Ignore storage errors
    }
    return currentLang;
  }

  function t(key, params) {
    const table = DICT[currentLang] || DICT.en;
    const raw = Object.prototype.hasOwnProperty.call(table, key)
      ? table[key]
      : (Object.prototype.hasOwnProperty.call(DICT.en, key) ? DICT.en[key] : key);

    if (typeof raw !== 'string') return raw;
    if (!params) return raw;

    return raw.replace(/\{(\w+)\}/g, (match, name) => {
      if (Object.prototype.hasOwnProperty.call(params, name) && params[name] !== undefined) {
        return String(params[name]);
      }
      return match;
    });
  }

  function defaultNames() {
    const table = DICT[currentLang] || DICT.en;
    return table.defaultNames.slice();
  }

  const api = {
    LANG_KEY,
    LANGS,
    DICT,
    detect,
    getLang,
    setLang,
    t,
    defaultNames,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MJI18n = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
