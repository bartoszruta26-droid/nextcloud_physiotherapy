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

test('atlas and catalogue filters intersect and reset from a later page without refetching', async () => {
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const atlas = get('atlas');
  const arm = element('button'), leg = element('button'), shape = element('path');
  arm.dataset.area = shape.dataset.area = 'arm';
  leg.dataset.area = 'leg';
  atlas.querySelectorAll = selector => selector.startsWith('button') ? [arm, leg] : [shape];
  atlas.contains = node => [arm, leg, shape].includes(node);
  const row = (id, title, bodyRegion, equipment = '', editable = false, updatedAt = 0) =>
    Object.freeze({id, title, bodyRegion, equipment, editable, updatedAt, difficulty: 'easy', category: 'fitness'});
  const rows = Object.freeze([
    ...Array.from({length:27}, (_, i) => row('l'+i, 'Zestaw '+i, 'Kolano')),
    row('a','Próba A','Łokieć'),
    row('b','Próba B','Łokieć','Pasek',false,9),
    row('c','Próba C','Łokieć','',true),
  ]);
  get('app').dataset.api = '/synthetic/catalogue';
  const requests = [];
  vm.runInNewContext(source, {
    document: {
      getElementById: id => get(id.replace(/^physio-/, '')),
      createElement: element,
    },
    OC: { requestToken:'fixture' },
    PhysioCatalogueFilter,
    fetch: async (url, {method}) => {
      requests.push([url, method]);
      return {ok:true, json:async () => rows};
    },
  });
  await new Promise(resolve => setImmediate(resolve));

  const count = () => get('catalogue-count').textContent;
  const titles = () => get('list').children
    .filter(node => node.tag === 'article').map(node => node.children[0].textContent);
  assert.equal(count(), 'Wyniki: 30 / 30 · strona 1 z 2');
  get('catalogue-next').emit('click');
  assert.equal(count(), 'Wyniki: 30 / 30 · strona 2 z 2');

  atlas.emit('click', {target:{closest:() => arm}});
  assert.equal(arm.getAttribute('aria-pressed'), 'true');
  assert.equal(leg.getAttribute('aria-pressed'), 'false');
  assert.equal(shape.classList.contains('selected'), true);
  assert.equal(count(), 'Wyniki: 3 / 30 · strona 1 z 1');

  for (const [field, value] of [
    ['filter','fitness'], ['region','Łokieć'], ['difficulty-filter','easy'], ['sort','recent']
  ]) {
    get(field).value = value;
    get(field).emit('change');
  }
  assert.deepEqual(titles(), ['Próba B','Próba A','Próba C']);

  get('scope').value = 'shared';
  get('scope').emit('change');
  get('no-equipment').checked = true;
  get('no-equipment').emit('change');
  get('search').value = 'proba';
  get('search').emit('input');
  assert.deepEqual(titles(), ['Próba A']);

  get('catalogue-reset').emit('click');
  assert.equal(count(), 'Wyniki: 30 / 30 · strona 1 z 2');
  assert.equal(get('catalogue-prev').disabled, true);
  assert.equal(get('catalogue-next').disabled, false);
  assert.equal(arm.getAttribute('aria-pressed'), 'false');
  assert.equal(shape.classList.contains('selected'), false);
  for (const field of ['filter','region','difficulty-filter','scope']) {
    assert.equal(get(field).value, '', field);
  }
  assert.equal(get('sort').value, 'title');
  assert.deepEqual(titles().slice(0,3), ['Próba A','Próba B','Próba C']);
  assert.equal(get('no-equipment').checked, false);
  assert.equal(get('search').value, '');
  assert.deepEqual(requests, [['/synthetic/catalogue','GET']]);
});
