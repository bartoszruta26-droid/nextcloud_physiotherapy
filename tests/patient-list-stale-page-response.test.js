/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf("\n form.addEventListener('submit'", start);
assert.ok(start >= 0 && end > start);

for (const outcome of ['old success', 'old error']) {
  test('latest directory page and keyboard focus survive ' + outcome, async () => {
    const calls = [], handlers = {};
    const document = {activeElement:null, getElementById() { return null; }};
    const control = id => ({
      disabled:false, dataset:{}, value:'',
      addEventListener(_, fn) { handlers[id] = fn; },
      focus() { document.activeElement = this; }
    });
    const search = control('search'), state = control('state');
    const prev = control('prev'), next = control('next'), status = {};
    const list = {children:[], replaceChildren() { this.children = []; }};
    const el = (parent, tag, text) => {
      const element = {tag, text, children:[]};
      parent.children.push(element);
      return element;
    };
    const api = vm.runInNewContext(
      'let rows=[],offset=0,loadTicket=0,pageLoaded=false;\n' +
      source.slice(start,end) + '\n({load,offset:()=>offset})',
      {document,list,search,state,prev,next,status,el,button() {},
        req(url) { return new Promise((resolve,reject) => calls.push({url,resolve,reject})); }}
    );
    const load = api.load();
    calls[0].resolve(Array.from({length:100}, (_, i) =>
      ({id:'first-'+i,givenName:'Pierwszy',familyName:String(i)})));
    await load;
    next.focus();

    const old = handlers.next(), recent = handlers.next();
    assert.deepEqual(calls.map(x=>x.url), ['?offset=0','?offset=100','?offset=100']);
    calls[2].resolve([{id:'fresh',givenName:'Nowszy',familyName:'Wiersz'}]);
    await recent;
    assert.equal(document.activeElement, prev, 'focus moves when the Next button is disabled');
    // Simulate continuing to the search field before the older response arrives.
    search.focus();
    if (outcome === 'old success') {
      calls[1].resolve([{id:'stale',givenName:'Starszy',familyName:'Wiersz'}]);
    } else {
      calls[1].reject(new Error('Nieaktualny błąd'));
    }
    await old;
    assert.equal(api.offset(), 100);
    assert.equal(prev.disabled, false);
    assert.equal(next.disabled, true);
    assert.equal(list.children.length, 1);
    assert.equal(list.children[0].children[0].text, 'Nowszy Wiersz');
    assert.equal(status.textContent, 'Załadowano rekordy na stronie: 1');
    assert.equal(document.activeElement, search);
  });
}
