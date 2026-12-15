/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('page boundary moves focus to the remaining paging control', async () => {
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
  const bytes = new TextEncoder().encode('title,category\n'+Array.from({length:51},(_,i)=>'Próba '+i+',fitness').join('\n'));
  control('file').files = [{name:'fixture.csv', size:bytes.length, arrayBuffer:async () => bytes.buffer}];
  vm.runInNewContext(ui, {
    document:{getElementById:lookup, createElement:element, createTextNode:text=>text, get activeElement(){return active;}},
    OC:{requestToken:'offline-fixture'}, PhysioImport,
    fetch:async (_url, req) => { requests.push(req.method); return {ok:true,json:async()=>[]}; },
  });
  await control('file').change();
  const next=control('next'),prev=control('prev'),search=control('search');
  next.focus();next.click();
  assert.equal(active,next);
  assert.match(control('count').textContent,/strona 2 \/ 3/);
  next.click();
  assert.equal(next.disabled,true);
  assert.equal(active,prev);
  assert.match(control('count').textContent,/strona 3 \/ 3/);
  prev.click();
  assert.equal(active,prev);
  prev.click();
  assert.equal(prev.disabled,true);
  assert.equal(active,next);
  search.focus();next.click();next.click();
  assert.equal(active,search);
  assert.deepEqual(requests,['GET']);
});
