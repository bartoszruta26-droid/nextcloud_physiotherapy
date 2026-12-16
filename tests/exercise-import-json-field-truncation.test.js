/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const marker = '🟢';
const fields = [['instructions', 16000, v=>({instructions:[v]})],
                  ['equipment', 1000, v=>({equipment:v})],
                  ['bodyRegion', 160, v=>({primaryMuscles:[v]})]];
for (const [field, limit, build] of fields) {
  test(`JSON ${field} truncation preserves supplementary characters at the limit`, () => {
    const boundary = 'ą'.repeat(limit - 1) + marker;
    const records = [-1, 0, 1].map((delta, idx) => ({
      name:'Fikcyjny przykład ' + idx,
      ...build(delta < 0 ? boundary.slice(0, -2) : boundary + (delta === 1 ? 'Z' : '')),
    }));
    const result = prepareFile(JSON.stringify(records), 'fixture.json');
    assert.equal(result.rejected, 0, field);
    const expected = [boundary.slice(0, -2), boundary, boundary];
    assert.deepEqual(result.items.map((item, index) => item[field] === expected[index]), [true, true, true], field);
    assert.deepEqual(result.items.map(item => Array.from(item[field]).length), [limit - 1, limit, limit], field);
  });
}
