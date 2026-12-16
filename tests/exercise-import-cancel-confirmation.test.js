/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('leaving import confirmation without saving preserves the preview for an explicit retry', async () => {
  const nodes = new Map();
  const calls = [];
  let confirmed = false;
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
  get('physio-app').dataset = {api: '/fixture'};
  vm.runInNewContext(readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8'), {
    document: {getElementById: get, createElement: element, createTextNode: text => text},
    PhysioImport, OC: {requestToken: 'fixture'},
    confirm: () => confirmed,
    fetch: async (_url, request) => {
      calls.push(request.method === 'POST' ? JSON.parse(request.body).exercise.title : request.method);
      return {ok: true, json: async () => []};
    }
  });
  const control = suffix => get('physio-import-' + suffix);
  const bytes = new TextEncoder().encode('title,category\nPróba,fitness');
  control('file').files = [{ name: 'synthetic.csv', size: bytes.length, arrayBuffer: async () => bytes.buffer }];
  await control('file').change();
  const checkbox = control('preview').children[0].children[0];
  checkbox.checked = true;
  checkbox.change();
  const statusBefore = control('status').textContent;
  const countBefore = control('count').textContent;

  await control('save').click();
  assert.deepEqual(calls, ['GET']);
  assert.equal(control('preview').children[0].children[0], checkbox);
  assert.equal(checkbox.checked, true);
  assert.equal(control('save').disabled, false);
  assert.equal(control('status').textContent, statusBefore);
  assert.equal(control('count').textContent, countBefore);

  confirmed = true;
  await control('save').click();
  assert.deepEqual(calls, ['GET', 'GET', 'Próba']);
  assert.equal(control('save').disabled, true);
});
