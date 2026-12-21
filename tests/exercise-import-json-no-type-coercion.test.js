/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const prepare = (rows, existing = []) => prepareFile(JSON.stringify(rows), 'synthetic.json', existing);

test('only string entries contribute to the instructions and regions of a synthetic exercise', () => {
  const result = prepare([{
    name: 'Fikcyjna sekwencja', category: 'stretching', level: 'intermediate',
    instructions: ['Pierwszy\tkrok', 0, {label: 'Nie instrukcja'}, null, ['Zagnieżdżona próba'], 'Drugi krok'],
    primaryMuscles: ['okolica A', true, null, ['Nie okolica'], 'okolica B'],
    equipment: {label: 'Nie sprzęt'},
  }]);
  assert.equal(result.rejected, 0);
  assert.equal(result.items.length, 1);
  const [item] = result.items;
  assert.equal(item.instructions, 'Pierwszy\tkrok\nDrugi krok');
  assert.equal(item.bodyRegion, 'okolica A, okolica B');
  assert.equal(item.equipment, '');
  assert.equal(item.category, 'gymnastics');
  assert.equal(item.difficulty, 'intermediate');
});

test('unsupported field shapes cannot manufacture a different deduplication identity', () => {
  const first = prepare([{name: 'Fikcyjna para', primaryMuscles: ['okolica A']}]).items[0];
  const result = prepare([
    {name: 'Fikcyjna para', primaryMuscles: ['okolica A', 0, {id: 'field'}], equipment: ['pas']},
    {name: 'Fikcyjna para', primaryMuscles: ['okolica A'], equipment: 'pas'},
    {name: 'Inna para', primaryMuscles: 'not a list', instructions: 'not a list', equipment: 0},
  ], [Object.freeze(first)]);
  assert.equal(result.duplicates, 1);
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(x => [x.title, x.bodyRegion, x.equipment, x.instructions]), [
    ['Fikcyjna para', 'okolica A', 'pas', ''],
    ['Inna para', '', '', ''],
  ]);
});
