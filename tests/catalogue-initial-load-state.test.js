/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioCatalogueFilter = require('../js/catalogue-filter.js');

const source = readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
function element(tag = '') {
  const attributes = new Map(), listeners = new Map(), classes = new Set();
  return {
    tag, value: '', checked: false, dataset: {}, children: [], disabled: false,
    setAttribute: (k, v) => attributes.set(k, v),
    getAttribute: k => attributes.get(k),
    classList: {
      toggle: (k, enabled) => enabled ? classes.add(k) : classes.delete(k),
      contains: k => classes.has(k),
    },
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    get options() { return this.children; },
    addEventListener: (name, listener) => listeners.set(name, listener),
    emit(name, event = {}) { listeners.get(name)(event); },
  };
}

function fixture(hash = "") {
  const nodes = new Map(), pending = [], requests = [];
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const atlas = get('atlas'), arm = element('button'), shape = element('path');
  arm.dataset.area = shape.dataset.area = 'arm';
  atlas.querySelectorAll = selector => selector.startsWith('button') ? [arm] : [shape];
  atlas.contains = node => arm === node || shape === node;
  get('app').dataset.api = '/synthetic/catalogue';
  get('catalogue-prev').disabled = get('catalogue-next').disabled = true;
  vm.runInNewContext(source, {
    document: {
      getElementById: id => get(id.replace(/^physio-/, '')),
      createElement: element,
    },
    location: { hash, pathname: '/synthetic', search: '' },
    OC: { requestToken: 'fixture' },
    PhysioCatalogueFilter,
    fetch: (url, { method }) => {
      requests.push([url, method]);
      return new Promise(resolve => pending.push(resolve));
    },
  });
  const reply = async (rows, status = 200) => {
    pending.shift()({ ok: status === 200, status, json: async () => rows });
    await new Promise(resolve => setImmediate(resolve));
  };
  const count = () => get('catalogue-count').textContent;
  return { get, arm, requests, count, reply };
}

test('atlas deep link and early search do not announce an empty catalogue before its first reply', async () => {
  const f = fixture('#physio-area-arm');
  assert.equal(f.count(), 'Katalog nie został jeszcze wczytany.');
  assert.equal(f.arm.getAttribute('aria-pressed'), 'true');
  f.get('search').value = 'próba';
  f.get('search').emit('input');
  assert.equal(f.count(), 'Katalog nie został jeszcze wczytany.');
  assert.equal(f.get('list').children.length, 0);
  assert.equal(f.get('catalogue-next').disabled, true);
  await f.reply([{id:'demo-a',title:'Próba A',category:'fitness',bodyRegion:'Łokieć'},
                 {id:'demo-b',title:'Próba B',category:'fitness',bodyRegion:'Kolano'}]);
  assert.equal(f.count(), 'Wyniki: 1 / 2 · strona 1 z 1');
  assert.equal(f.get('list').children[0].children[0].textContent, 'Próba A');
  assert.deepEqual(f.requests, [['/synthetic/catalogue','GET']]);
});

test('only an actual empty response produces the zero-results message', async () => {
  const empty = fixture(), failed = fixture();
  await empty.reply([]);
  assert.equal(empty.count(), 'Wyniki: 0 / 0 · strona 1 z 1');
  assert.equal(empty.get('list').children[0].textContent, 'Nie znaleziono ćwiczeń.');
  await failed.reply(undefined, 503);
  failed.get('search').emit('input');
  assert.equal(failed.count(), 'Katalog nie został jeszcze wczytany.');
  assert.equal(failed.get('status').textContent, 'Błąd HTTP 503');
  assert.equal(failed.get('list').children.length, 0);
});
