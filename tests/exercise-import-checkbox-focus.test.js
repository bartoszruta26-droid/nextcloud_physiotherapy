/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('toggling an import checkbox leaves the focused row in place', async () => {
  const ui = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');
  const nodes = new Map(), requests = [];
  let active;
  function element() {
    return {children:[], value:'', files:[],
      append(...children) { this.children.push(...children); },
      replaceChildren() {
        if (this.children.some(label => label.children?.includes(active))) active = null;
        this.children = [];
      },
      focus() { active = this; },
      addEventListener(type, cb) { this[type] = cb; },
    };
  }
  function lookup(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  lookup('physio-app').dataset = {api:'/fixture'};
  const control = id => lookup('physio-import-' + id);
  const bytes = new TextEncoder().encode('title,category\nPróba A,fitness\nPróba B,fitness');
  control('file').files = [{name:'fixture.csv', size:bytes.length, arrayBuffer:async () => bytes.buffer}];
  vm.runInNewContext(ui, {
    document:{getElementById:lookup, createElement:element, createTextNode:text=>text},
    OC:{requestToken:'offline-fixture'}, PhysioImport,
    fetch:async (_url, req) => { requests.push(req.method); return {ok:true,json:async()=>[]}; },
  });
  await control('file').change();
  const preview = control('preview');
  const [first, second] = preview.children.map(label => label.children[0]);
  second.focus();
  second.checked = true;
  second.change();
  assert.equal(active, second);
  assert.equal(preview.children[0].children[0], first);
  assert.equal(preview.children[1].children[0], second);
  assert.match(control('count').textContent, /Zaznaczono: 1 \/ 100/);
  assert.equal(control('save').disabled, false);
  assert.equal(control('clear').disabled, false);
  second.checked = false;
  second.change();
  assert.equal(active, second);
  assert.match(control('count').textContent, /Zaznaczono: 0 \/ 100/);
  assert.equal(control('save').disabled, true);
  assert.equal(control('clear').disabled, true);
  assert.deepEqual(requests, ['GET']);
});
