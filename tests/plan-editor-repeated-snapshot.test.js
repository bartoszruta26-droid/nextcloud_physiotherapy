/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

async function submitChangedSnapshots(change) {
  const elements = new Map(), writes = [];
  function element(tag = '') {
    return {tag, children: [], value: '', dataset: {}, textContent: '',
      append(x) { this.children.push(x); }, replaceChildren() { this.children = []; },
      before() {}, focus() {}, setAttribute() {},
      addEventListener(type, cb) { this[type] = cb; }};
  }
  function get(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  get('physio-app').dataset = {plansApi:'/fake-plans', api:'/fake-catalogue'};
  const form = get('physio-plan-form');
  form.elements = {id:element(), title:element(), description:element()};
  form.querySelector = () => element('button');
  form.reset = () => {};
  const plan = {id:'fixture', revision:3, title:'Konspekt próbny', description:'',
    items:[{exerciseId:'same', title:'Migawka A', notes:'Notatka A'},
           {exerciseId:'same', title:'Migawka B', notes:'Notatka B'}]};
  const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  vm.runInNewContext(source, {
    document:{getElementById:get, createElement:element}, confirm:()=>true,window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},
    OC:{requestToken:'offline-fixture'},
    fetch:async (url, req) => {
      if (req.method === 'PUT') writes.push([url, JSON.parse(req.body)]);
      return {ok:true, json:async () => url === '/fake-plans' ? [plan] : []};
    },
  });
  await new Promise(resolve => setImmediate(resolve));
  const card = get('physio-plan-list').children[0];
  const controls = card.children.find(x => x.className === 'physio-plan-controls');
  await controls.children.find(x => x.textContent === 'Edytuj').click();
  const draft = get('physio-plan-items');
  await change(draft);
  await form.submit({preventDefault() {}});
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], '/fake-plans/fixture');
  assert.equal(writes[0][1].revision, 3);
  assert.deepEqual(plan.items.map(x => [x.title,x.sourceIndex]), [['Migawka A',undefined],['Migawka B',undefined]]);
  return writes[0][1].plan.items.map(x => [x.exerciseId, x.sourceIndex, x.title, x.notes]);
}

test('reordering duplicate exercise IDs keeps each saved snapshot index on submit', async () => {
  const submitted = await submitChangedSnapshots(draft =>
    draft.children[1].children.find(x => x.textContent === '↑').click());
  assert.deepEqual(submitted, [
    ['same', 1, 'Migawka B', 'Notatka B'],
    ['same', 0, 'Migawka A', 'Notatka A'],
  ]);
});

test('removing the first of two duplicate exercises preserves the second saved snapshot', async () => {
  const submitted = await submitChangedSnapshots(draft =>
    draft.children[0].children.find(x => x.textContent === 'Usuń z konspektu').click());
  assert.deepEqual(submitted, [['same', 1, 'Migawka B', 'Notatka B']]);
});
