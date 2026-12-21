/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {create, inspect} = require('../js/plan-section-templates.js');

const item = (id, index) => Object.freeze({
  exerciseId: id, title: 'Syntetyczny krok', section: 'Fikcyjna sekcja',
  notes: 'Wystąpienie ' + index, sets: 1, repetitions: 2,
  durationSeconds: 0, restSeconds: 0, sourceIndex: index,
});
const catalogue = (...ids) => Object.freeze(ids.map(id => Object.freeze({id})));

test('two occurrences of one catalogue ID need two free slots, not two catalogue entries', () => {
  const section = Object.freeze([item('a', 0), item('a', 1)]);
  const available = catalogue('a');
  assert.deepEqual(inspect(section, available, 98), {count: 2, missing: 0, canPaste: true});
  assert.deepEqual(inspect(section, available, 99), {count: 2, missing: 0, canPaste: false});
});

test('missing occurrences are counted individually and do not allow a partial paste', () => {
  const section = Object.freeze([item('a', 0), item('b', 1), item('b', 2)]);
  assert.deepEqual(inspect(section, catalogue('a'), 0), {count: 3, missing: 2, canPaste: false});
  assert.deepEqual(inspect(section, catalogue('a', 'b'), 97), {count: 3, missing: 0, canPaste: true});
  assert.deepEqual(inspect(section, catalogue('a', 'b'), 98), {count: 3, missing: 0, canPaste: false});
});

test('saving and renaming a template preserves repeated rows without retaining snapshot indices', () => {
  const state = create();
  const section = Object.freeze([item('a', 4), item('a', 2)]);
  state.save('Szkic próbny', section);
  state.rename('Szkic próbny', 'Szkic drugi');
  const copy = state.load('Szkic drugi');
  assert.deepEqual(copy.map(row => [row.exerciseId, row.notes]), [
    ['a', 'Wystąpienie 4'], ['a', 'Wystąpienie 2'],
  ]);
  assert.equal(copy.some(row => Object.hasOwn(row, 'sourceIndex')), false);
  assert.notEqual(copy[0], copy[1]);
  copy[0].notes = 'Zmieniono tylko lokalną kopię';
  assert.equal(state.load('Szkic drugi')[0].notes, 'Wystąpienie 4');
});
