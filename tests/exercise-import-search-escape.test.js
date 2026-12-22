/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

test('Escape clears only the local import search, retaining hidden selections', async () => {
  const ui = fs.readFileSync(path.join(__dirname, '../js/import-ui.js'), 'utf8');
  const nodes = new Map(), requests = [];
  let active;
  function element() {
    return {children:[], value:'', files:[],
      append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; },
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
  const bytes = new TextEncoder().encode('title,category\n'+Array.from({length:51},(_,i)=>
    'Próba '+String(i).padStart(2,'0')+',fitness').join('\n'));
  control('file').files = [{name:'fixture.csv', size:bytes.length, arrayBuffer:async () => bytes.buffer}];
  vm.runInNewContext(ui, {
    document:{getElementById:lookup, createElement:element, createTextNode:text=>text, get activeElement(){return active;}},
    OC:{requestToken:'offline-fixture'}, PhysioImport,
    fetch:async (_url, req) => { requests.push(req.method); return {ok:true,json:async()=>[]}; },
  });
  await control('file').change();
  const search=control('search'), next=control('next'), count=control('count'), preview=control('preview');
  next.click();
  const selected=preview.children[1].children[0];
  const selectedLabel=preview.children[1].children[1];
  selected.checked=true;
  selected.change();
  search.focus();
  search.value='brak pasującego tekstu';
  search.input();
  assert.match(count.textContent,/Zaznaczono: 1 \/ 100 · wyniki: 0/);
  const prompt = control('status').textContent;
  const press = overrides => {
    let calls=0;
    search.keydown?.({key:'Escape', preventDefault(){calls++;}, ...overrides});
    return calls;
  };
  for (const overrides of [{key:'Enter'}, {defaultPrevented:true}, {isComposing:true},
    {altKey:true}, {ctrlKey:true}, {metaKey:true}, {shiftKey:true}]) {
    assert.equal(press(overrides),0);
    assert.equal(search.value,'brak pasującego tekstu');
  }
  assert.equal(press({}),1);
  assert.equal(search.value,'');
  assert.match(count.textContent,/Zaznaczono: 1 \/ 100 · wyniki: 51 · strona 1 \/ 3/);
  assert.equal(control('status').textContent,prompt);
  assert.equal(active,search);
  assert.equal(control('save').disabled,false);
  assert.equal(press({}),0);
  next.click();
  assert.deepEqual(preview.children.filter(row=>row.children[0].checked).map(row=>row.children[1]),[selectedLabel]);
  assert.deepEqual(requests,['GET']);
});
