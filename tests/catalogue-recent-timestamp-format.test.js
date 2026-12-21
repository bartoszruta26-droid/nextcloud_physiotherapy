/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {filterRows} = require('../js/catalogue-filter.js');

function order(updatedAt) {
  const fixtures = [
    {id: 'bad', title: 'Ćwiczenie 1', updatedAt},
    {id: 'known', title: 'Ćwiczenie 2', updatedAt: 8},
  ];
  return filterRows(fixtures, {sort: 'recent'}).map(row => row.id);
}

test('recent order rejects non-decimal and fractional values as timestamps', () => {
  for (const malformed of ['0x20', '0b11111', '0o31', '1e3', '9.5', 9.5,
    '+10', '９９', Number.MAX_SAFE_INTEGER + 1, '9007199254740993']) {
    assert.deepEqual(order(malformed), ['known', 'bad'], String(malformed));
  }
});

test('recent order accepts integer seconds and legacy decimal strings', () => {
  for (const seconds of [9, '9', ' 09 ', Number.MAX_SAFE_INTEGER]) {
    assert.deepEqual(order(seconds), ['bad', 'known'], String(seconds));
  }
});
