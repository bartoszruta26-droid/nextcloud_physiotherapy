/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const match = source.split('\n').find(line => line.includes("'Dodaj ćwiczenie',()=>"));
assert.ok(match);

test('the editor accepts the hundredth exercise without exceeding the limit', () => {
  const draft = Array.from({length: 99}, (_, i) => Object.freeze({
    exerciseId: 'fixture-' + i, title: 'Fikcyjna pozycja ' + i, notes: 'Uwaga ' + i
  }));
  const original = draft.slice();
  const chooser = {value: 'fixture-extra'};
  const catalogue = [
    {id: 'fixture-extra', title: 'Dodatkowa próba', repetitions: 3},
    {id: 'fixture-replacement', title: 'Następna próba', repetitions: 2}
  ];
  let add, renders = 0;
  const start = source.indexOf(' function appendExercise(');
  const end = source.indexOf(' let atlasAction;', start);
  assert.ok(start >= 0 && end > start);
  vm.runInNewContext(source.slice(start, end), {
    form: {querySelector: () => null},
    document: {getElementById: id => id},
    button(id, _label, fn) { assert.equal(id, 'physio-plan-actions'); add = fn; },
    draft, catalogue, chooser, fields: {repetitions: 'Powtórzenia'},
    renderDraft() { renders++; }
  });
  add();
  assert.equal(draft.length, 100);
  assert.equal(draft[99].exerciseId, 'fixture-extra');
  assert.equal(draft[99].repetitions, 3);
  assert.equal(renders, 1);

  chooser.value = 'fixture-replacement';
  const beforeRejected = draft.slice();
  assert.throws(() => add(), /Limit 100 ćwiczeń/);
  assert.deepEqual(draft, beforeRejected);
  assert.equal(renders, 1);

  draft.pop();
  add();
  assert.deepEqual(draft.slice(0, 99), original);
  assert.equal(draft.length, 100);
  assert.equal(draft[99].exerciseId, 'fixture-replacement');
  assert.equal(renders, 2);
});
