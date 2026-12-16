/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('unsaved editor changes do not leak into opening a saved plan', async () => {
  const source = readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const nodes = new Map();
  function element(tag = '') {
    return {
      tag, children: [], value: '', dataset: {}, textContent: '',
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      before() {}, setAttribute() {}, focus() {},
      addEventListener(type, handler) { this[type] = handler; },
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, { ...element(), id });
    return nodes.get(id);
  }
  get('physio-app').dataset = {plansApi:'/fixture/plans', api:'/fixture/catalogue'};
  const form = get('physio-plan-form');
  const submitControl=element('button');submitControl.disabled=false;form.querySelector=()=>submitControl;
  form.elements = {id:element(), title:element(), description:element()};
  form.reset = () => { for (const node of Object.values(form.elements)) node.value = ''; };
  const saved = {id:'synthetic', title:'Konspekt A', revision:4, description:'',
    items:['A','B'].map(title => ({title, section:'Sekcja', notes:'Pierwotna notatka',
      sets:1, repetitions:0, durationSeconds:5, restSeconds:0}))};
  const requests = [], opened = [];
  vm.runInNewContext(source, {
    document:{getElementById:get,createElement:element},
    confirm:()=>true,window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){},PhysioPlayerUI:{open(plan) { opened.push(structuredClone(plan)); }}},
    OC:{requestToken:'fixture'},
    fetch:async (url, {method}) => {
      requests.push([url,method]);
      return {ok:true,json:async () => url === '/fixture/plans' ? [saved] : []};
    },
  });
  await new Promise(resolve => setImmediate(resolve));

  const card = get('physio-plan-list').children[0];
  const controls = card.children.find(node => node.className === 'physio-plan-controls');
  const action = label => controls.children.find(node => node.textContent === label).click();
  const draft = get('physio-plan-items');
  const notes = row => row.children.find(node => node.textContent.trim() === 'Uwagi').children[0];
  const order = () => draft.children.map(row => row.children[0].textContent);

  await action('Edytuj');
  form.elements.title.value = 'Niezapisana nazwa';
  notes(draft.children[0]).value = 'Niezapisana notatka';
  notes(draft.children[0]).input();
  await draft.children[0].children.find(node => node.textContent === '↓').click();
  assert.deepEqual(order(), ['B','A']);
  assert.equal(notes(draft.children[1]).value, 'Niezapisana notatka');

  await action('Odtwórz');
  assert.equal(opened.length, 1);
  assert.equal(opened[0].title, 'Konspekt A');
  assert.equal(opened[0].revision, 4);
  assert.deepEqual(opened[0].items.map(row => [row.title,row.notes]),
    [['A','Pierwotna notatka'],['B','Pierwotna notatka']]);

  await form.children.find(node => node.textContent === 'Nowy konspekt').click();
  assert.deepEqual(order(), []);
  await action('Edytuj');
  assert.deepEqual(order(), ['A','B']);
  assert.equal(form.elements.title.value, 'Konspekt A');
  assert.equal(notes(draft.children[0]).value, 'Pierwotna notatka');
  assert.deepEqual(requests, [['/fixture/catalogue','GET'],['/fixture/plans','GET']]);
});

