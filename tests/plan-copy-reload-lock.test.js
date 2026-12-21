/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {createCopyFlow} = require('../js/plan-copy.js');

const source = 'a'.repeat(32);
const first = 'b'.repeat(32);
const second = 'c'.repeat(32);
const exercise = 'd'.repeat(32);
const snapshot = id => ({
  id, revision: 1, title: 'Fikcyjna kopia', description: '',
  items: [{exerciseId: exercise, title: 'Fikcyjny krok', section: 'A', notes: '',
    sets: 1, repetitions: 0, durationSeconds: 0, restSeconds: 0}],
});

test('a confirmed copy remains busy through reload and leaves a newer editor draft alone', async () => {
  const calls = [], opened = [];
  let stamp = 0, beginReload, releaseReload;
  const waiting = new Promise(resolve => { beginReload = resolve; });
  const held = new Promise(resolve => { releaseReload = resolve; });
  const flow = createCopyFlow({
    async duplicate(id) {
      calls.push(id);
      return {id: calls.length === 1 ? first : second};
    },
    reload() {
      if (calls.length === 1) { beginReload(); return held; }
      return Promise.resolve([snapshot(first), snapshot(second)]);
    },
    editorStamp: () => stamp,
    mayOpen: () => true,
    open(plan) { opened.push(plan.id); },
  });

  const pending = flow.copy(source);
  await waiting;
  assert.equal(await flow.copy(source), 'busy');
  assert.deepEqual(calls, [source], 'confirmed write must not be repeated during reload');
  stamp++;
  releaseReload([snapshot(first)]);
  assert.equal(await pending, 'saved-not-opened');
  assert.deepEqual(opened, []);

  assert.equal(await flow.copy(source), 'opened');
  assert.deepEqual(calls, [source, source]);
  assert.deepEqual(opened, [second], 'explicit next action opens only the new receipt');
});
