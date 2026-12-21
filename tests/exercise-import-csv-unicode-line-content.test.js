/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

const text = 'Alfa\u2028Beta\u2029Gamma\u0085Delta';

for (const newline of ['\n', '\r\n']) {
  test('CSV preserves Unicode separators as text with ' + JSON.stringify(newline) + ' records', () => {
    const input = [
      'title,category,instructions',
      'Fikcyjna A,fitness,"' + text + newline + 'Epsilon"',
      'Fikcyjna B,gymnastics,' + text,
      'Fikcyjna C,fitness,koniec',
    ].join(newline);
    const out = prepareCsv(input);
    assert.deepEqual(out.items.map(({title,instructions}) => [title,instructions]), [
      ['Fikcyjna A', text + newline + 'Epsilon'],
      ['Fikcyjna B', text],
      ['Fikcyjna C', 'koniec'],
    ]);
    assert.equal(out.rejected, 0);
    assert.equal(out.duplicates, 0);
  });
}
