const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

const source = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

test('explicit import retry skips both a confirmed save and an unconfirmed save found in the catalogue', async () => {
  const elements = new Map(), stored = [], calls = [];
  function element() {
    return {
      value: '', files: [], disabled: false, children: [],
      append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; },
      addEventListener(type, cb) { this[type] = cb; },
    };
  }
  function getElementById(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  getElementById('physio-app').dataset = { api: '/fixture' };
  const confirmation = [];
  vm.runInNewContext(source, {
    document: { getElementById, createElement: element, createTextNode: x => x },
    OC: { requestToken: 'fictional' }, PhysioImport,
    confirm: text => { confirmation.push(text); return true; },
    fetch: async (_url, req) => {
      if (req.method === 'GET') {
        calls.push('GET');
        return { ok: true, json: async () => stored.slice() };
      }
      const { exercise } = JSON.parse(req.body);
      calls.push(exercise.title);
      stored.push(exercise);
      if (exercise.title === 'Próba B') throw Error('Fikcyjna utrata odpowiedzi');
      return { ok: true, json: async () => ({}) };
    },
  });
  const control = id => getElementById('physio-import-' + id);
  const bytes = new TextEncoder().encode('title,category\nPróba A,fitness\nPróba B,fitness\nPróba C,fitness');
  control('file').files = [{ name: 'fixture.csv', size: bytes.length, arrayBuffer: async () => bytes.buffer }];
  await control('file').change();
  control('select-page').click();
  await control('save').click();
  assert.deepEqual(calls, ['GET', 'GET', 'Próba A', 'Próba B']);
  assert.match(control('status').textContent, /Potwierdzone zapisy: 1; pominięte: 0/);
  assert.match(control('count').textContent, /Zaznaczono: 2 \/ 100/);

  await control('save').click();
  assert.deepEqual(calls, ['GET', 'GET', 'Próba A', 'Próba B', 'GET', 'Próba C']);
  assert.deepEqual(stored.map(x => x.title), ['Próba A', 'Próba B', 'Próba C']);
  assert.equal(confirmation.length, 2);
  assert.match(control('status').textContent, /Zapisano 1; pominięto 1/);
  const preview=control('preview').children;
  assert.equal(preview.length, 3);
  assert.match(preview[0].children[1], /Próba A.*\(zapisano\)/);
  assert.match(preview[1].children[1], /Próba B.*\(już w katalogu\)/);
  assert.doesNotMatch(preview[1].children[1], /\(zapisano\)/);
  assert.match(preview[2].children[1], /Próba C.*\(zapisano\)/);
  assert.equal(preview[1].children[0].disabled, true);
  assert.equal(control('save').disabled, true);
});
