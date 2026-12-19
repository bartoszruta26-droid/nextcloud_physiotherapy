const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepareFile } = require('../js/exercise-import.js');

test('a duplicate from another format cannot replace the original provenance', () => {
  const json = JSON.stringify([{ name: 'Próba A', category: 'strength' }]);
  const csv = 'title,category,description\nPRÓBA A,fitness,Syntetyczny opis\nDruga próba,fitness,Drugi opis';
  const original = prepareFile(json, 'fixture.json').items[0];
  const originalDescription = original.description;
  assert.match(originalDescription, /Free Exercise DB/);
  const result = prepareFile(csv, 'fixture.csv', [Object.freeze(original)]);
  assert.equal(result.duplicates, 1);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(item => item.title), ['Druga próba']);
  assert.match(result.items[0].description, /^Źródło: lokalny CSV \(licencja niezweryfikowana\)\./);
  assert.doesNotMatch(result.items[0].description, /Free Exercise DB/);
  assert.equal(original.description, originalDescription);
});

test('local JSON syntax and embedded claims do not verify origin or licensing', () => {
  const data = JSON.stringify([
    { name: 'Syntetyczna próba A', category: 'strength', license: 'CC0-1.0', source: 'Inny katalog' },
    { name: 'Syntetyczna próba B', category: 'stretching', license: 'Unlicense', source: 'Free Exercise DB' },
  ]);
  const result = prepareFile(data, 'exercises.json');
  assert.equal(result.rejected, 0);
  assert.equal(result.duplicates, 0);
  assert.equal(result.items.length, 2);
  for (const item of result.items) {
    assert.equal(item.description, 'Źródło: lokalny JSON w formacie Free Exercise DB (pochodzenie i licencja niezweryfikowane).');
    assert.doesNotMatch(item.description, /CC0|Unlicense|Inny katalog/);
    assert.equal(item.mediaReference, '');
  }
});
