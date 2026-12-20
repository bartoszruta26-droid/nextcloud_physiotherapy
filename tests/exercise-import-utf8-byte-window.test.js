/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { decodeImportText, prepareFile } = require('../js/exercise-import.js');

test('exercise import allows exactly ten million UTF-8 bytes, not ten million decoded characters', () => {
  const byteLimit = 10000000;
  const exact = new TextEncoder().encode('ż'.repeat(byteLimit / 2));
  assert.equal(exact.byteLength, byteLimit);
  assert.equal(decodeImportText(exact).length, byteLimit / 2);
  const larger = new Uint8Array(byteLimit + 1);
  larger.set(exact);
  larger[byteLimit] = 0x61;
  assert.throws(() => decodeImportText(larger), /Limit pliku: 10 MB/);
});

test('UTF-8 import sees only the selected byte view', () => {
  const csv = new TextEncoder().encode('title,category\nPróba łąki,fitness\n');
  const storage = new Uint8Array(csv.byteLength + 2).fill(0xff);
  storage.set(csv, 1);
  const selected = storage.subarray(1, -1);
  assert.throws(() => decodeImportText(storage), /nie jest poprawnym tekstem UTF-8/);
  const imported = prepareFile(decodeImportText(selected), 'scenariusz.csv');
  assert.equal(imported.rejected, 0);
  assert.deepEqual(imported.items.map(item => item.title), ['Próba łąki']);
});
