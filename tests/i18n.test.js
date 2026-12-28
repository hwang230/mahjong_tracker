'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const i18n = require('../i18n.js');

test('en and zh-Hant dictionaries have identical key sets and valid non-empty values', () => {
  const enKeys = Object.keys(i18n.DICT.en).sort();
  const zhKeys = Object.keys(i18n.DICT['zh-Hant']).sort();
  assert.deepEqual(enKeys, zhKeys);

  for (const lang of i18n.LANGS) {
    const dict = i18n.DICT[lang];
    assert.ok(Array.isArray(dict.defaultNames));
    assert.equal(dict.defaultNames.length, 4);
    for (const name of dict.defaultNames) {
      assert.equal(typeof name, 'string');
      assert.ok(name.length > 0);
    }

    for (const key of enKeys) {
      if (key === 'defaultNames') continue;
      assert.equal(typeof dict[key], 'string', `${lang}.${key} should be a string`);
      assert.ok(dict[key].length > 0, `${lang}.${key} should not be empty`);
    }
  }
});

test('t() interpolates parameters in en and zh-Hant', () => {
  i18n.setLang('en');
  assert.equal(i18n.getLang(), 'en');
  assert.equal(i18n.t('round', { n: 3 }), 'Round 3');
  assert.deepEqual(i18n.defaultNames(), ['East', 'South', 'West', 'North']);

  i18n.setLang('zh-Hant');
  assert.equal(i18n.getLang(), 'zh-Hant');
  assert.equal(i18n.t('round', { n: 3 }), '第 3 局');
  assert.equal(i18n.t('logSelfdraw', { n: 2, winner: 'A', tai: 4 }), '第2局 · A 自摸 4 台');
  assert.deepEqual(i18n.defaultNames(), ['東家', '南家', '西家', '北家']);

  // Missing param keeps placeholder token
  assert.equal(i18n.t('round', {}), '第 {n} 局');

  i18n.setLang('en');
});

test('unknown key returns key and invalid setLang is ignored', () => {
  i18n.setLang('en');
  assert.equal(i18n.t('nonexistentKey'), 'nonexistentKey');

  i18n.setLang('fr');
  assert.equal(i18n.getLang(), 'en');

  i18n.setLang('zh-Hant');
  i18n.setLang('ja');
  assert.equal(i18n.getLang(), 'zh-Hant');

  i18n.setLang('en');
});
