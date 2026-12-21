/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const importer = require('../js/exercise-import.js');
const ui = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

function fixture(readCatalogue = async () => []) {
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
      return {ok: true, json: readCatalogue};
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

function deferred() {
  let resolve, reject;
  const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
  return {promise, resolve, reject};
}

function selectFile(ui, name, read) {
  ui.get('file').files = [{name, size: 80, arrayBuffer: read}];
  return ui.get('file').change();
}

for (const stage of ['late file', 'failed file', 'failed catalogue']) {
  test(stage + ' cannot replace or clear the newer exercise preview', async () => {
    const pending = deferred();
    let reads = 0;
    const f = fixture(() => ++reads === 1 && stage === 'failed catalogue' ? pending.promise : []);
    const buffer = value => new TextEncoder().encode(value).buffer;
    const first = selectFile(f, 'old.csv', () => stage === 'failed catalogue'
      ? Promise.resolve(buffer('title,category\nOld fixture,fitness\n')) : pending.promise);
    // Let the older GET reach json() before the second preview starts.
    await Promise.resolve();
    await selectFile(f, 'new.json', async () => buffer('[{"name":"New fixture"}]'));
    const newRow = f.get('preview').children[0];
    const checkbox = newRow.children[0];
    checkbox.checked = true;
    checkbox.change();
    const status = f.get('status').textContent;
    assert.equal(newRow.children[1], ' New fixture – ');
    assert.equal(f.get('save').disabled, false);
    if (stage === 'late file') pending.resolve(buffer('title,category\nOld fixture,fitness\n'));
    else pending.reject(new Error('Old preview failed'));
    await first;
    assert.equal(f.get('preview').children[0], newRow);
    assert.equal(f.get('status').textContent, status);
    assert.equal(checkbox.checked, true);
    assert.equal(f.get('save').disabled, false);
    assert.equal(f.writes(), 0);
  });
}

for (const state of ['empty selection', 'oversized selection', 'malformed UTF-8']) {
  for (const outcome of ['success', 'failure']) {
    test(`late ${outcome} leaves the newer ${state} non-actionable`, async () => {
      const earlier = deferred();
      const f = fixture();
      const file = f.get('file');
      const old = selectFile(f, 'old.csv', () => earlier.promise);
      if (state === 'empty selection') {
        file.files = [];
      } else if (state === 'oversized selection') {
        file.files = [{name: 'new.json', size: 10_000_001, arrayBuffer() {
          assert.fail('oversized fixture must not be read');
        }}];
      } else {
        file.files = [{name: 'new.json', size: 2,
          arrayBuffer: async () => Uint8Array.of(0xc3, 0x28).buffer}];
      }
      await file.change();
      const expected = state === 'empty selection' ? /^$/ :
        state === 'oversized selection' ? /Limit 10 MB/ : /UTF-8/;
      const assertLatestState = () => {
        assert.match(f.get('status').textContent, expected);
        if (state === 'oversized selection')
          assert.equal(f.get('status').textContent, 'Limit 10 MB');
        assert.deepEqual(f.get('preview').children, []);
        assert.match(f.get('count').textContent, /Zaznaczono: 0 \/ 100 · wyniki: 0/);
        for (const action of ['save', 'select-page', 'clear']) assert.equal(f.get(action).disabled, true);
      };
      assertLatestState();
      if (outcome === 'success')
        earlier.resolve(new TextEncoder().encode('title,category\nOld fixture,fitness\n').buffer);
      else earlier.reject(new Error('Old preview failed'));
      await old;
      assertLatestState();
      await f.get('save').click();
      assert.equal(f.writes(), 0);
    });
  }
}
