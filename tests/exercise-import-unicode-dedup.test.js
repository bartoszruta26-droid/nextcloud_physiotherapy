/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepareFile } = require('../js/exercise-import.js');

test('CSV and JSON match canonically equivalent keys without rewriting the survivor', () => {
  const json = JSON.stringify([{ name: 'Próba Łąka', category: 'strength',
    primaryMuscles: ['bark'], equipment: 'Pas' }]);
  const first = Object.freeze(prepareFile(json, 'synthetic.json').items[0]);
  const csv = [
    'title,category,bodyRegion,equipment,description',
    'Pro\u0301ba Ła\u0328ka,fitness,BARK,Ｐａｓ,Alternatywny tekst',
    'Proba Łąka,fitness,bark,Pas,Osobny tekst',
  ].join('\r\n');
  const result = prepareFile(csv, 'synthetic.csv', Object.freeze([first]));

  assert.equal(result.duplicates, 1);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(item => item.title), ['Proba Łąka']);
  assert.match(result.items[0].description, /lokalny CSV/);
  assert.equal(first.title, 'Próba Łąka');
  assert.equal(first.equipment, 'Pas');
  assert.match(first.description, /Free Exercise DB/);
});

test('normalization is applied to deduplication only, not to the first stored spelling', () => {
  const original = 'Pro\u0301ba C';
  assert.notEqual(original, original.normalize('NFC'));
  const json = JSON.stringify([{ name: original }, { name: 'Próba C' }]);
  const result = prepareFile(json, 'synthetic.json');
  assert.equal(result.duplicates, 1);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(item => item.title), [original]);
});
