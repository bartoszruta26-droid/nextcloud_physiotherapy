/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { regions, filterRows } = require('../js/catalogue-filter.js');

test('region list keeps first display spellings and uses natural order after deduplication', () => {
  const rows = Object.freeze([
    Object.freeze({ id: 'first', title: 'A', bodyRegion: ' Łokieć 10 ' }),
    Object.freeze({ id: 'second', title: 'B', bodyRegion: 'lokiec 2' }),
    Object.freeze({ id: 'third', title: 'C', bodyRegion: 'ŁOKIEĆ 10' }),
    Object.freeze({ id: 'fourth', title: 'D', bodyRegion: '\u00a0' }),
    Object.freeze({ id: 'fifth', title: 'E', bodyRegion: 'Łokieć 2' }),
  ]);
  assert.deepEqual(regions(rows), ['lokiec 2', 'Łokieć 10']);
  assert.deepEqual(filterRows(rows, {region: 'lokiec 2'}).map(x => x.id), ['second', 'fifth']);
  assert.deepEqual(filterRows(rows, {region: 'Łokieć 10'}).map(x => x.id), ['first', 'third']);
  assert.deepEqual(rows.map(x => x.id), ['first', 'second', 'third', 'fourth', 'fifth']);
});
