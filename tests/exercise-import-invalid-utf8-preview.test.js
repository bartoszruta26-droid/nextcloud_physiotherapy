/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const importer = require('../js/exercise-import.js');
const ui = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

function fixture() {
  const nodes = new Map();
  let writes = 0;
  function element() {
    return {children: [], files: [], value: '', textContent: '', disabled: false,
      addEventListener(type, fn) { this[type] = fn; },
      append(...values) { this.children.push(...values); },
      replaceChildren() { this.children = []; }};
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  get('physio-app').dataset = {api: '/fictional'};
  vm.runInNewContext(ui, {
    document: {getElementById: get, createElement: element, createTextNode: text => text},
    PhysioImport: importer,
    OC: {requestToken: 'fictional'},
    confirm: () => true,
    fetch: async (_url, options) => {
      if (options.method !== 'GET') writes++;
      return {ok: true, json: async () => []};
    },
  });
  return {get: name => get('physio-import-' + name), writes: () => writes};
}

test('an invalid UTF-8 selection clears the prior staged row and never stages replacement text', async () => {
  const f = fixture();
  const choose = async bytes => {
    f.get('file').files = [{name: 'fixture.json', size: bytes.length,
      arrayBuffer: async () => Uint8Array.from(bytes).buffer}];
    await f.get('file').change();
  };
  await choose(Buffer.from('[{"name":"Próba pierwsza"}]'));
  const first = f.get('preview').children[0].children[0];
  first.checked = true;
  first.change();
  assert.equal(f.get('save').disabled, false);

  await choose(Buffer.concat([Buffer.from('[{"name":"Próba '), Buffer.from([0xc3]),
    Buffer.from('("}]')]));
  assert.match(f.get('status').textContent, /UTF-8/);
  assert.deepEqual(f.get('preview').children, []);
  assert.match(f.get('count').textContent, /Zaznaczono: 0 \/ 100 · wyniki: 0/);
  assert.equal(f.get('save').disabled, true);
  await f.get('save').click();
  assert.equal(f.writes(), 0);

  await choose(Buffer.from('[{"name":"Próba ponowna"}]'));
  assert.equal(f.get('preview').children[0].children[1], ' Próba ponowna – ');
  assert.doesNotMatch(f.get('status').textContent, /UTF-8/);
  assert.equal(f.get('save').disabled, true);
});
