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

test('a failed page applies the latest search to the last confirmed records', async () => {
  const calls = [], handlers = {};
  const control = id => ({addEventListener(_, fn) { handlers[id] = fn; }});
  const search = Object.assign(control('search'), {value:'Próba', dataset:{}});
  const state = Object.assign(control('state'), {value:'active'});
  const prev = control('prev'), next = control('next'), status = {};
  const list = {children:[], replaceChildren() { this.children=[]; }};
  const el = (parent, tag, text) => {
    const element = {tag, text, children:[]};
    parent.children.push(element);
    return element;
  };
  const api = vm.runInNewContext(
    'let rows=[],offset=0,loadTicket=0,pageLoaded=false;\n' +
    source.slice(start,end) + '\n({load, offset:()=>offset})',
    {list, search, state, prev, next, status, el, button() {},
      req(url) { return new Promise((resolve,reject) => calls.push({url,resolve,reject})); }},
  );
  const rows = Array.from({length:100}, (_, i) =>
    ({id:'fic-'+i, givenName:'Próba', familyName:String(i), archived:false}));
  const loading = api.load();
  calls[0].resolve(rows);
  await loading;
  assert.equal(list.children.length, 100);

  const upcoming = handlers.next();
  assert.equal(calls[1].url, '?offset=100');
  search.value = 'brak dopasowania';
  handlers.search();
  assert.deepEqual(list.children, [], 'no empty-state claim while the response is pending');
  calls[1].reject(new Error('Błąd próbnego odczytu'));
  await upcoming;

  assert.equal(status.textContent, 'Błąd próbnego odczytu');
  assert.equal(api.offset(), 0);
  assert.equal(prev.disabled, true);
  assert.equal(next.disabled, false);
  assert.deepEqual(list.children.map(n=>n.text), ['Na tej stronie nie ma kartotek pasujących do filtrów.']);
  search.value = 'Próba';
  handlers.search();
  assert.equal(list.children.length, 100);
  assert.deepEqual(calls.map(c=>c.url), ['?offset=0','?offset=100']);

  const retry = handlers.next();
  assert.equal(calls[2].url, '?offset=100', 'retry starts from the last confirmed page');
  search.value = 'Beta';
  handlers.search();
  state.value = 'archived';
  handlers.state();
  assert.deepEqual(list.children, [], 'changing two filters does not claim an empty result');
  calls[2].resolve([
    {id:'fic-beta-current', givenName:'Beta', familyName:'Bieżąca', archived:false},
    {id:'fic-beta-old', givenName:'Beta', familyName:'Próba', archived:true},
    {id:'fic-delta-old', givenName:'Delta', familyName:'Inna', archived:true},
  ]);
  await retry;
  assert.equal(api.offset(), 100);
  assert.equal(prev.disabled, false);
  assert.equal(next.disabled, true);
  assert.equal(status.textContent, 'Załadowano rekordy na stronie: 3');
  assert.equal(list.children.length, 1);
  assert.deepEqual(list.children[0].children.map(n=>n.text), ['Beta Próba','Archiwalny']);
  assert.equal(search.value, 'Beta');
  assert.equal(state.value, 'archived');
});
