/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('bulk selection is unavailable on a completed preview but available on a new page', async () => {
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
  const bytes = new TextEncoder().encode('title,category\n'+Array.from({length:26},(_,i)=>'Próba '+(i+1)+',fitness').join('\n')+'');
  control('file').files = [{name:'fixture.csv', size:bytes.length, arrayBuffer:async () => bytes.buffer}];
  vm.runInNewContext(ui, {
    confirm:()=>true,
    document:{getElementById:lookup, createElement:element, createTextNode:text=>text, get activeElement(){return active;}},
    OC:{requestToken:'offline-fixture'}, PhysioImport,
    fetch:async (_url, req) => { requests.push(req.method); return {ok:true,json:async()=>[]}; },
  });
  await control('file').change();
  assert.equal(control('select-page').disabled, false);
  control('select-page').click();
  await control('save').click();
  assert.equal(control('preview').children.length, 25);
  assert.equal(control('select-page').disabled, true);
  assert.match(control('status').textContent, /Zapisano 25/);
  control('next').click();
  assert.equal(control('preview').children.length, 1);
  assert.equal(control('select-page').disabled, false);
  control('prev').click();
  assert.equal(control('select-page').disabled, true);
  assert.deepEqual(requests, ['GET','GET',...Array(25).fill('POST')]);
});
