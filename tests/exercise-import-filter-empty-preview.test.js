/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('unmatched import searches explain the empty preview and retain a hidden selection', async () => {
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
    document:{getElementById:lookup, createElement:element, createTextNode:text=>text, get activeElement(){return active;}},
    OC:{requestToken:'offline-fixture'}, PhysioImport,
    fetch:async (_url, req) => { requests.push(req.method); return {ok:true,json:async()=>[]}; },
  });
  assert.deepEqual(control('preview').children,[]);
  await control('file').change();
  const search=control('search'),list=control('preview');
  const first=list.children[0].children[0];
  first.checked=true;first.change();
  search.focus();search.value='nieobecny wpis';search.input();
  assert.equal(active,search);
  assert.equal(list.children.length,1);
  assert.equal(list.children[0].textContent,'Nie znaleziono ćwiczeń w podglądzie. Zmień wyszukiwanie.');
  assert.match(control('count').textContent,/Zaznaczono: 1 \/ 100 · wyniki: 0/);
  assert.equal(control('save').disabled,false);
  search.value='';search.input();
  assert.equal(list.children[0].children[0].checked,true);
  assert.equal(active,search);
  assert.deepEqual(requests,['GET']);
  control('file').files=[];await control('file').change();
  assert.deepEqual(list.children,[]);
  assert.equal(control('status').textContent,'');
  assert.deepEqual(requests,['GET']);
});
