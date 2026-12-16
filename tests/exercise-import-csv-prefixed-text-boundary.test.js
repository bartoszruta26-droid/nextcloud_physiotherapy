/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

const fields = {
  description: ['Źródło: lokalny CSV (licencja niezweryfikowana).', 12000],
  precautions: ['Zweryfikuj instrukcje i przydatność ćwiczenia przed użyciem.', 6000],
};
const fixture = (field, text) =>
  'title,category,' + field + '\r\n"Fikcyjny wpis",fitness,"' + text + '"\r\n';

for (const [field, [prefix, limit]] of Object.entries(fields)) {
  test(field + ' includes its prefix and separator in the Unicode text budget', () => {
    const available = limit - Array.from(prefix).length - 1;
    const exact = 'a'.repeat(available - 1) + '🍀';
    const accepted = prepareCsv(fixture(field, exact));
    assert.equal(accepted.rejected, 0);
    assert.equal(accepted.items[0][field], prefix + '\n' + exact);
    assert.equal(Array.from(accepted.items[0][field]).length, limit);
    const over = prepareCsv(fixture(field, exact + 'x'));
    assert.deepEqual(over.items, []);
    assert.equal(over.rejected, 1);
    assert.equal(over.rejectionReasons.other, 1);
  });
}

test('empty description and precautions contain the respective prefix without a trailing separator', () => {
  const item = prepareCsv('title,category,description,precautions\nPróba,fitness,,').items[0];
  for (const [field, [prefix]] of Object.entries(fields)) assert.equal(item[field], prefix);
});
