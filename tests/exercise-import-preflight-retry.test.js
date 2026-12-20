/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const PhysioImport = require('../js/exercise-import.js');
const source = fs.readFileSync(require.resolve('../js/import-ui.js'), 'utf8');

for (const mode of ['unavailable', 'not-an-array']) {
  test(`an unsuccessful catalogue check (${mode}) blocks all writes until explicit retry`, async () => {
    const nodes = new Map(), calls = [], writes = [];
    let reads = 0, active, approvals = 0;
    function element() {
      return {children: [], value: '', files: [],
        append(...items) {this.children.push(...items);},
        replaceChildren() {this.children = [];},
        focus() {active = this;},
        addEventListener(type, cb) {this[type] = cb;},
      };
    }
    function lookup(id) {
      if (!nodes.has(id)) nodes.set(id, element());
      return nodes.get(id);
    }
    lookup('physio-app').dataset = {api: '/fixture'};
    const get = id => lookup('physio-import-' + id);
    const bytes = new TextEncoder().encode('title,category\nPróba A,fitness\nPróba B,fitness');
    get('file').files = [{name: 'fixture.csv', size: bytes.length, arrayBuffer: async () => bytes.buffer}];
    vm.runInNewContext(source, {
      document: {getElementById: lookup, createElement: element, createTextNode: x => x,
        get activeElement() {return active;}},
      OC: {requestToken: 'offline-fixture'}, PhysioImport,
      confirm() {approvals++; return true;},
      fetch: async (_url, req) => {
        calls.push(req.method);
        if (req.method === 'POST') {
          writes.push(JSON.parse(req.body).exercise.title);
          return {ok: true, json: async () => ({})};
        }
        reads++;
        if (reads === 2) {
          if (mode === 'unavailable') throw Error('fixture catalogue unavailable');
          return {ok: true, json: async () => ({items: []})};
        }
        if (reads === 3) return {ok: true, json: async () => [{title: 'Próba A', category: 'fitness'}]};
        return {ok: true, json: async () => []};
      },
    });

    await get('file').change();
    get('select-page').click();
    get('save').focus();
    await get('save').click();
    assert.deepEqual(calls, ['GET', 'GET']);
    assert.deepEqual(writes, []);
    assert.match(get('status').textContent, /Potwierdzone zapisy: 0; pominięte: 0; przerwano/);
    assert.match(get('count').textContent, /Zaznaczono: 2 \/ 100/);
    assert.equal(get('save').disabled, false);
    assert.equal(active, get('save'));

    await get('save').click();
    assert.equal(approvals, 2);
    assert.deepEqual(calls, ['GET', 'GET', 'GET', 'POST']);
    assert.deepEqual(writes, ['Próba B']);
    assert.match(get('status').textContent, /Zapisano 1; pominięto 1/);
    assert.equal(get('save').disabled, true);
  });
}
