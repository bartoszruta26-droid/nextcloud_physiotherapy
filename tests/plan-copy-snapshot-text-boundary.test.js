/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { createCopyFlow } = require('../js/plan-copy.js');

const source = 'a'.repeat(32), id = 'b'.repeat(32);
const item = { exerciseId: 'c'.repeat(32), title: 'Próba', section: 'Fikcyjna',
  notes: '', sets: 1, repetitions: 2, durationSeconds: 0, restSeconds: 0 };
const complete = { id, revision: 1, title: 'Fikcyjna kopia', description: '', items: [item] };
const malformed = [
  ['revision as a string', { ...complete, revision: '1' }],
  ['blank title with Unicode whitespace', { ...complete, title: '\u00a0\n' }],
  ['missing description', { ...complete, description: undefined }],
  ['notes as a number', { ...complete, items: [{ ...item, notes: 0 }] }],
  ['repetitions as a string', { ...complete, items: [{ ...item, repetitions: '2' }] }],
];
for (const [label, snapshot] of malformed) {
  test('confirmed copy does not open a malformed snapshot: ' + label, async () => {
    const calls = [];
    const flow = createCopyFlow({
      duplicate: async sourceId => { calls.push(['duplicate', sourceId]); return {id}; },
      reload: async () => { calls.push(['reload']); return [snapshot]; },
      editorStamp: () => 'draft-1',
      mayOpen: () => assert.fail('invalid snapshot must not reach editor admission'),
      open: () => assert.fail('invalid snapshot must not overwrite the editor'),
    });
    assert.equal(await flow.copy(source), 'saved-not-listed');
    assert.deepEqual(calls, [['duplicate', source], ['reload']]);
  });
}
test('empty optional text and zero timing remain valid in a confirmed snapshot', async () => {
  const opened = [];
  const flow = createCopyFlow({ duplicate: async () => ({id}), reload: async () => [complete],
    editorStamp: () => 1, mayOpen: () => true, open: snapshot => opened.push(snapshot) });
  assert.equal(await flow.copy(source), 'opened');
  assert.deepEqual(opened, [complete]);
});
