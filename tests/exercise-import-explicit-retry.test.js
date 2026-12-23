const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

const source = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

async function exerciseExplicitRetry({ firstReconciliationFailure = null, reorderReconciliation = false, persistBeforeFailure = true } = {}) {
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
  let reads = 0;
  vm.runInNewContext(source, {
    document: { getElementById, createElement: element, createTextNode: x => x },
    OC: { requestToken: 'fictional' }, PhysioImport,
    confirm: text => { confirmation.push(text); return true; },
    fetch: async (_url, req) => {
      if (req.method === 'GET') {
        calls.push('GET');
        if (++reads === 3 && firstReconciliationFailure) {
          if (firstReconciliationFailure === 'http') return { ok: false, status: 503 };
          if (firstReconciliationFailure === 'invalid-json') {
            return new Response('{', { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          if (firstReconciliationFailure === 'null-member') {
            return new Response(JSON.stringify([...stored, null]), {
              status: 200, headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ items: stored }), {
            status: 200, headers: { 'Content-Type': 'application/json' },
          });
        }
        const snapshot = stored.slice();
        if (reorderReconciliation && reads >= 3) snapshot.reverse();
        return { ok: true, json: async () => snapshot };
      }
      const { exercise } = JSON.parse(req.body);
      calls.push(exercise.title);
      if (exercise.title === 'Próba B' && calls.filter(x => x === 'Próba B').length === 1) {
        if (persistBeforeFailure) stored.push(exercise);
        throw Error('Fikcyjna utrata odpowiedzi');
      }
      stored.push(exercise);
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

  if (firstReconciliationFailure) {
    await control('save').click();
    assert.deepEqual(calls, ['GET', 'GET', 'Próba A', 'Próba B', 'GET']);
    assert.deepEqual(stored.map(x => x.title), ['Próba A', 'Próba B']);
    assert.match(control('status').textContent, /przerwano/);
    if (firstReconciliationFailure === 'http') {
      assert.match(control('status').textContent, /HTTP 503/);
    } else {
      assert.doesNotMatch(control('status').textContent, /HTTP 503/);
    }
    assert.match(control('count').textContent, /Zaznaczono: 2 \/ 100/);
    assert.equal(control('save').disabled, false);
  }

  await control('save').click();
  assert.deepEqual(calls, ['GET', 'GET', 'Próba A', 'Próba B', 'GET',
    ...(firstReconciliationFailure ? ['GET'] : []), ...(persistBeforeFailure ? [] : ['Próba B']), 'Próba C']);
  assert.deepEqual(stored.map(x => x.title), ['Próba A', 'Próba B', 'Próba C']);
  assert.equal(confirmation.length, firstReconciliationFailure ? 3 : 2);
  assert.match(control('status').textContent, persistBeforeFailure ? /Zapisano 1; pominięto 1/ : /Zapisano 2; pominięto 0/);
  assert.equal(control('save').disabled, true);
}

test('explicit import retry skips both a confirmed save and an unconfirmed save found in the catalogue',
  () => exerciseExplicitRetry());
test('failed reconciliation does not POST or clear the pending import selection',
  () => exerciseExplicitRetry({ firstReconciliationFailure: 'http' }));

test('HTTP 200 with invalid JSON cannot authorize another import POST',
  () => exerciseExplicitRetry({ firstReconciliationFailure: 'invalid-json' }));
test('HTTP 200 with non-array JSON cannot authorize another import POST',
  () => exerciseExplicitRetry({ firstReconciliationFailure: 'wrong-shape' }));

test('a null catalogue entry does not permit retry, even after valid catalogue rows',
  () => exerciseExplicitRetry({ firstReconciliationFailure: 'null-member' }));
test('reordered catalogue after an uncertain save does not duplicate the imported exercise',
  () => exerciseExplicitRetry({ reorderReconciliation: true }));

test('an unconfirmed save absent in a new catalogue snapshot is retried once before the remaining row',
  () => exerciseExplicitRetry({ persistBeforeFailure: false }));
