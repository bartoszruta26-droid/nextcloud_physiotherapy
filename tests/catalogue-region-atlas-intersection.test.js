/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { filterRows } = require('../js/catalogue-filter.js');

const rows = Object.freeze([
  Object.freeze({id: 'elbow', title: 'A', bodyRegion: 'Łokieć'}),
  Object.freeze({id: 'both', title: 'B', bodyRegion: 'Łokieć; stopa'}),
  Object.freeze({id: 'foot', title: 'C', bodyRegion: 'Stopa'}),
  Object.freeze({id: 'other', title: 'D', bodyRegion: 'Opis własny: stopa'}),
]);

const ids = options => filterRows(rows, options).map(row => row.id);

test('the atlas selects a recognized member of a compound region, not substrings', () => {
  assert.deepEqual(ids({area: 'foot'}), ['both', 'foot']);
  assert.deepEqual(ids({area: 'arm'}), ['elbow', 'both']);
});

test('the exact region selection intersects with the atlas instead of widening it', () => {
  assert.deepEqual(ids({region: 'LOKIEC', area: 'arm'}), ['elbow']);
  assert.deepEqual(ids({region: 'LOKIEC', area: 'foot'}), []);
  assert.deepEqual(ids({region: 'LOKIEC; STOPA', area: 'foot'}), ['both']);
  assert.deepEqual(ids({region: 'OPIS WLASNY: STOPA'}), ['other']);
});
