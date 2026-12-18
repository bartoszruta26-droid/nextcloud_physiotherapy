/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const PhysioImport = require('../js/exercise-import.js');
const ui = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');

function element() {
  const handlers = new Map();
  return {
    value:'', disabled:false, children:[],
    addEventListener(name,handler) { handlers.set(name,handler); },
    emit(name) { return handlers.get(name)(); },
    append(...items) { this.children.push(...items); },
    replaceChildren() { this.children = []; },
  };
}

test('selection limit applies across preview pages without writing records', async () => {
  const nodes = new Map();
  const lookup = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const get = id => lookup('physio-import-' + id);
  lookup('physio-app').dataset = { api:'/synthetic/catalogue' };
  const rows = Array.from({ length:105 }, (_,i) =>
    ({ name: 'Etykieta fikcyjna ' + String(i).padStart(3,'0'), category:'strength' }));
  const body = JSON.stringify(rows);
  get('file').files = [{ name:'fixture.json', size:Buffer.byteLength(body),
    text: async () => body, arrayBuffer: async () => new TextEncoder().encode(body).buffer }];
  const requests = [];
  vm.runInNewContext(ui, {
    document: { getElementById:lookup, createElement:element, createTextNode:s => s },
    PhysioImport, OC:{ requestToken:'synthetic' },
    fetch:async (url, init) => {
      requests.push([url,init.method]);
      assert.equal(init.method,'GET');
      return { ok:true, json:async () => [] };
    },
  });
  await get('file').emit('change');
  assert.match(get('count').textContent,/Zaznaczono: 0 \/ 100.*strona 1 \/ 5/);
  for(let i=0;i<4;i++) {
    get('select-page').emit('click');
    get('next').emit('click');
  }
  const checks = () => get('preview').children.map(label => label.children[0]);
  assert.equal(checks().length,5);
  get('select-page').emit('click');
  assert.ok(checks().every(check => !check.checked));
  assert.match(get('status').textContent,/Limit wyboru/);
  const attempt = checks()[0];
  attempt.checked = true;
  attempt.emit('change');
  assert.equal(attempt.checked,false);
  assert.match(get('status').textContent,/Limit wyboru/);
  assert.match(get('count').textContent,/Zaznaczono: 100 \/ 100/);
  get('prev').emit('click');
  assert.match(get('status').textContent,/Limit wyboru/);
  const previous = checks()[0];
  assert.equal(previous.checked,true);
  previous.checked = false;
  previous.emit('change');
  assert.match(get('status').textContent,/Nowe: 105/);
  get('next').emit('click');
  get('select-page').emit('click');
  assert.deepEqual(Array.from(checks(), check => Boolean(check.checked)),[true,false,false,false,false]);
  assert.match(get('status').textContent,/Limit wyboru/);
  get('clear').emit('click');
  assert.match(get('status').textContent,/Nowe: 105/);
  get('prev').emit('click');
  assert.ok(checks().every(check => !check.checked));
  assert.equal(get('save').disabled,true);
  assert.deepEqual(requests,[['/synthetic/catalogue','GET']]);
});
