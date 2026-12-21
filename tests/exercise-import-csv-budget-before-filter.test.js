/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

const duplicate = 'Wpis powtórzony,fitness';
const invalid = 'Wpis odrzucony,błędna-kategoria';
const unique = i => 'Wpis unikatowy ' + i + ',fitness';
const file = records => ['title,category', ...records].join('\r\n');

test('CSV accepts 5000 logical records and reports each disposition even with blank lines', () => {
  const rows = [];
  for (let i = 0; i < 1000; i++) rows.push(duplicate, ' \t', invalid, duplicate, invalid, unique(i));
  const result = prepareCsv(file(rows));
  assert.equal(result.items.length, 1001);
  assert.equal(result.duplicates, 1999);
  assert.equal(result.rejected, 2000);
  assert.equal(result.rejectionReasons.other, 2000);
  assert.deepEqual(result.items.map(item => item.title),
    ['Wpis powtórzony', ...Array.from({length: 1000}, (_, i) => 'Wpis unikatowy ' + i)]);
});

for (const [label, final] of [['duplicate', duplicate], ['invalid', invalid]]) {
  test('a record classified as ' + label + ' at position 5001 exceeds the CSV limit before filtering', () => {
    const rows = Array.from({length: 5000}, (_, i) => i % 2 ? duplicate : invalid);
    assert.throws(() => prepareCsv(file([...rows, final])), {message: 'Limit CSV: 5000 rekordów'});
  });
}
