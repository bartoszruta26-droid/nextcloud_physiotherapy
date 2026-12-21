/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const fields = [
  ['instructions', 16000, text => [text], 'instructions'],
  ['primaryMuscles', 160, text => [text], 'bodyRegion'],
  ['equipment', 1000, text => text, 'equipment'],
];

for (const [field, length, encodeField, outputField] of fields) {
  test('JSON import validates the complete ' + field + ' before shortening it', () => {
    const prefix = 'Ż'.repeat(length);
    const valid = {name: 'Fikcyjny przykład', [field]: encodeField(prefix + ' końcówka')};
    const invalidControl = {...valid, [field]: encodeField(prefix + '\u0001')};
    const invalidUnicode = {...valid, [field]: encodeField(prefix + '\ud800')};
    const after = {name: 'Następny fikcyjny wpis'};
    for (const [invalid, reason] of [[invalidControl, 'other'], [invalidUnicode, 'invalidUnicode']]) {
      const result = prepareFile(JSON.stringify([invalid, valid, after]), 'fixture.json');
      assert.deepEqual(result.items.map(item => item.title), [valid.name, after.name]);
      assert.equal(result.items[0][outputField], prefix);
      assert.equal(result.rejectionReasons[reason], 1);
      assert.equal(result.rejected, 1);
      assert.equal(result.duplicates, 0, 'a rejected row must not reserve the valid row identity');
    }
  });
}
