'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const json = JSON.stringify([{name: 'Próba A', category: 'fitness'}]);
const csv = 'title,category\nPróba A,fitness\n';

test('the final suffix, not an earlier suffix, selects JSON', () => {
  const result = prepareFile(json, 'ćwiczenia.csv.JSON');
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, 'Próba A');
  assert.equal(result.rejected, 0);
});

test('the final suffix selects CSV and retains its unchecked-license notice', () => {
  const result = prepareFile(csv, 'ćwiczenia.json.CsV');
  assert.equal(result.items[0].title, 'Próba A');
  assert.match(result.items[0].description, /lokalny CSV \(licencja niezweryfikowana\)/);
  assert.equal(result.rejected, 0);
});

for (const [label, text, file] of [['JSON named CSV', json, 'ćwiczenia.json.csv'],
                                  ['CSV named JSON', csv, 'ćwiczenia.csv.json']]) {
  test(label + ' is not retried through the other parser', () => {
    assert.throws(() => prepareFile(text, file));
  });
}

for (const [text, name] of [[json, 'ćwiczenia.json.bak'], [csv, 'ćwiczenia.csv.bak']]) {
  test(name + ' is not a supported import', () => {
    assert.throws(() => prepareFile(text, name), /Wybierz plik \.json lub \.csv/);
  });
}
