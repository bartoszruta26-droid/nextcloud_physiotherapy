/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const start = 'title,category,instructions\r\nPierwsza próba,fitness,Tekst\r\n';

test('a doubled final quote is text and still needs its own closing quote', () => {
  const csv = start + 'Druga próba,fitness,"Utrzymaj pozycję ""A""';
  assert.throws(() => prepareFile(csv, 'proby.csv'), {message: 'Niezamknięte pole CSV'});
  const next = prepareFile(csv + '"', 'proby.csv');
  assert.deepEqual(next.items.map(row => row.instructions), ['Tekst', 'Utrzymaj pozycję "A"']);
  assert.equal(next.rejected, 0);
});

test('data after a closed quote invalidates the file rather than previewing earlier rows', () => {
  const csv = start + 'Druga próba,fitness,"Tekst"x\r\nTrzecia próba,fitness,Koniec';
  assert.throws(() => prepareFile(csv, 'proby.csv'), {message: 'Niepoprawne zakończenie pola CSV'});
  const next = prepareFile(csv.replace('"Tekst"x', '"Tekst"'), 'proby.csv');
  assert.deepEqual(next.items.map(row => row.title), ['Pierwsza próba', 'Druga próba', 'Trzecia próba']);
  assert.equal(next.rejected, 0);
});
