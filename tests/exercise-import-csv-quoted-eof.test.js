/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

test('CSV keeps commas and escaped quotes in instructions, including at end of file', () => {
 const header = 'title,category,instructions,equipment';
 const first = '"Fikcyjny, etap A",fitness,"Zapisz ""lewo"", potem ""prawo""",""';
 const last = 'Fikcyjny etap B,gymnastics,"Zapisz ""dwa, trzy""",';
 for (const ending of ['', '\r\n']) {
  const result = prepareCsv([header, first, last].join('\r\n') + ending);
  assert.equal(result.duplicates, 0);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(({title,instructions,equipment}) => [title,instructions,equipment]), [
   ['Fikcyjny, etap A', 'Zapisz "lewo", potem "prawo"', ''],
   ['Fikcyjny etap B', 'Zapisz "dwa, trzy"', ''],
  ]);
 }
});

test('CSV distinguishes an explicit empty last field from a missing field', () => {
 const header = 'title,category,instructions,equipment\r\n';
 for (const row of ['Fikcyjny,fitness,Test,','Fikcyjny,fitness,Test,""']) {
  const result = prepareCsv(header + row);
  assert.equal(result.items[0].equipment, '');
 }
 assert.throws(() => prepareCsv(header + 'Fikcyjny,fitness,Test'), /Niezgodna liczba kolumn CSV/);
});
