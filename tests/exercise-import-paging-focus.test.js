/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioImport = require('../js/exercise-import.js');

async function fixture() {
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
  return {control, requests, focused: () => active};
}

test('page boundary moves focus to the remaining paging control', async () => {
  const {control, requests, focused} = await fixture();
  const next=control('next'),prev=control('prev'),search=control('search');
  next.focus();next.click();
  assert.equal(focused(),next);
  assert.match(control('count').textContent,/strona 2 \/ 3/);
  next.click();
  assert.equal(next.disabled,true);
  assert.equal(focused(),prev);
  assert.match(control('count').textContent,/strona 3 \/ 3/);
  prev.click();
  assert.equal(focused(),prev);
  prev.click();
  assert.equal(prev.disabled,true);
  assert.equal(focused(),next);
  search.focus();next.click();next.click();
  assert.equal(focused(),search);
  assert.deepEqual(requests,['GET']);
});

test('preview search keeps both the keyboard focus and the choice hidden by a filter', async () => {
  const {control, requests, focused} = await fixture();
  const next=control('next'), search=control('search'), list=control('preview');
  next.click();
  const selected=list.children[0].children[0];
  selected.checked=true;
  selected.change();
  assert.match(control('count').textContent,/Zaznaczono: 1 \/ 100/);

  search.focus();
  search.value='brak pasującego tekstu';
  search.input();
  assert.equal(focused(),search);
  assert.match(control('count').textContent,/Zaznaczono: 1 \/ 100 · wyniki: 0 · strona 1 \/ 1/);
  assert.equal(control('select-page').disabled,true);

  search.value='  PROBA 25  ';
  search.input();
  assert.equal(focused(),search);
  assert.match(control('count').textContent,/Zaznaczono: 1 \/ 100 · wyniki: 1 · strona 1 \/ 1/);
  assert.equal(list.children[0].children[0].checked,true);
  assert.deepEqual(requests,['GET']);
});
