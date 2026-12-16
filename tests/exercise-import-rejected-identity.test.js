/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

test('a rejected CSV row does not reserve the identity of a later valid row', () => {
  const csv = [
    'title,category,difficulty,instructions',
    '  PRÓBA A  ,fitness,unsupported,nieprawidłowy wiersz',
    'Próba A,fitness,beginner,pierwszy poprawny opis',
    'próba a,fitness,beginner,duplikat opisu',
    'Próba B,fitness,beginner,drugi poprawny opis',
  ].join('\r\n');
  const out = prepareFile(csv, 'fixture.csv');
  assert.deepEqual(out.items.map(x => [x.title, x.instructions]), [
    ['Próba A', 'pierwszy poprawny opis'], ['Próba B', 'drugi poprawny opis'],
  ]);
  assert.equal(out.duplicates, 1);
  assert.equal(out.rejected, 1);
  assert.deepEqual(out.rejectionReasons, {missingName:0, nameTooLong:0, invalidUnicode:0, other:1});
});

test('invalid Unicode does not discard the first valid JSON row with the same identity', () => {
  const rows = [
    {name:'  PRÓBA A  ', instructions:['\uD800']},
    {name:'Próba A', instructions:['Fikcyjny opis A']},
    {name:'próba a', instructions:['Duplikat opisu']},
    {name:' ', instructions:['Brak nazwy']},
    {name:'Próba B', instructions:['Fikcyjny opis B']},
  ];
  const out = prepareFile(JSON.stringify(rows), 'fixture.json');
  assert.deepEqual(out.items.map(x => [x.title, x.instructions]), [
    ['Próba A', 'Fikcyjny opis A'], ['Próba B', 'Fikcyjny opis B'],
  ]);
  assert.equal(out.duplicates, 1);
  assert.equal(out.rejected, 2);
  assert.deepEqual(out.rejectionReasons, {missingName:1, nameTooLong:0, invalidUnicode:1, other:0});
});
