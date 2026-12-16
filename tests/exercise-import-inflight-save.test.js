/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('a second save event cannot repeat a batch while its first POST is pending', async () => {
  const nodes = new Map();
  const calls = [];
  let confirmations = 0;
  function element() {
    return {
      children: [], value: '', files: [], textContent: '', disabled: false,
      append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; },
      addEventListener(name, fn) { this[name] = fn; }
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  const replies = [];
  let release, markStarted;
  const pending = new Promise(resolve => { release = resolve; });
  const started = new Promise(resolve => { markStarted = resolve; });
  get('physio-app').dataset = {api: '/fixture'};
  vm.runInNewContext(readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8'), {
    document: {getElementById: get, createElement: element, createTextNode: text => text},
    PhysioImport, OC: {requestToken: 'fixture'},
    confirm: () => { confirmations++; return true; },
    fetch: async (_url, request) => {
      if (request.method === 'GET') {
        calls.push('GET');
        return {ok: true, json: async () => replies.slice()};
      }
      assert.equal(request.method, 'POST');
      const {exercise} = JSON.parse(request.body);
      calls.push(exercise.title);
      if (calls.length === 3) {
        markStarted();
        await pending;
      }
      replies.push(exercise);
      return {ok: true, json: async () => ({})};
    }
  });
  const control = suffix => get('physio-import-' + suffix);
  const bytes = new TextEncoder().encode('title,category\nPróba A,fitness\nPróba B,fitness');
  control('file').files = [{name: 'synthetic.csv', size: bytes.length, arrayBuffer: async () => bytes.buffer}];
  await control('file').change();
  function select(i) {
    const checkbox = control('preview').children[i].children[0];
    checkbox.checked = true;
    checkbox.change();
  }

  select(0);
  const first = control('save').click();
  await started;
  try {
    assert.equal(control('save').disabled, true);
    assert.equal(control('file').disabled, true);
    // Invoke the handler directly to test its guard, not the browser's disabled button.
    await control('save').click();
    assert.equal(confirmations, 1);
    assert.deepEqual(calls, ['GET', 'GET', 'Próba A']);
  } finally {
    release();
    await first;
  }
  assert.equal(control('file').disabled, false);
  assert.match(control('status').textContent, /Zapisano 1; pominięto 0/);
  select(1);
  await control('save').click();
  assert.equal(confirmations, 2);
  assert.deepEqual(calls, ['GET', 'GET', 'Próba A', 'GET', 'Próba B']);
  assert.deepEqual(replies.map(exercise => exercise.title), ['Próba A', 'Próba B']);
});
