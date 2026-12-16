/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const PhysioPlanText = require('../js/plan-text.js');

test('local JSON and TXT exports keep the saved version while a reordered draft is open', async () => {
  const source = readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const nodes = new Map();
  const downloads = new Map(), blobs = new Map(), cleanup = [], requests = [];
  function element(tag = '') {
    return {
      tag, children: [], value: '', dataset: {}, textContent: '',
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      before() {}, setAttribute() {}, focus() {},
      click() { downloads.set(this.download, blobs.get(this.href)); },
      addEventListener(type, handler) { this[type] = handler; },
    };
  }
  function get(id) {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  }
  get('physio-app').dataset = { plansApi: '/fixture/plans', api: '/fixture/catalogue' };
  const form = get('physio-plan-form');
  form.querySelector = () => ({disabled:false});
  form.elements = { id: element(), title: element(), description: element() };
  const saved = Object.freeze({
    id: 'private-fixture-id', revision: 4, updatedAt: 14, title: 'Zapisany konspekt', description: '',
    items: Object.freeze(['A', 'B'].map(title => Object.freeze({
      exerciseId: 'same-fixture', title, section: 'Sekcja', notes: 'Zapisana uwaga ' + title
    })))
  });
  vm.runInNewContext(source, {
    document: { getElementById: get, createElement: element }, window: {PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},
    OC: { requestToken: 'offline-fixture' }, confirm: () => true, Blob, PhysioPlanText,
    URL: {
      createObjectURL(blob) { const name = 'blob:fixture-' + blobs.size; blobs.set(name, blob); return name; },
      revokeObjectURL(name) { assert.ok(blobs.delete(name)); }
    },
    setTimeout(fn) { cleanup.push(fn); },
    fetch: async (url, {method}) => {
      requests.push([url, method]);
      return { ok: true, json: async () => url === '/fixture/plans' ? [saved] : [] };
    }
  });
  await new Promise(resolve => setImmediate(resolve));
  const card = get('physio-plan-list').children[0];
  const controls = card.children.find(node => node.className === 'physio-plan-controls');
  const action = label => controls.children.find(node => node.textContent === label).click();
  await action('Edytuj');
  const draft = get('physio-plan-items');
  const notes = row => row.children.find(node => node.textContent.trim() === 'Uwagi').children[0];
  form.elements.title.value = 'Niezapisana nazwa';
  const note = notes(draft.children[0]);
  note.value = 'Niezapisana uwaga';
  note.input();
  await draft.children[0].children.find(node => node.textContent === '↓').click();

  await action('JSON');
  await action('TXT');
  const json = JSON.parse(await downloads.get('konspekt.json').text());
  const txt = await downloads.get('konspekt.txt').text();
  assert.equal(json.plan.title, saved.title);
  assert.deepEqual(json.plan.items, saved.items);
  assert.ok(!('id' in json.plan) && !('revision' in json.plan));
  assert.ok(txt.startsWith(saved.title));
  assert.ok(txt.includes('Zapisana uwaga A') && txt.indexOf('Zapisana uwaga A') < txt.indexOf('Zapisana uwaga B'));
  assert.doesNotMatch(txt, /Niezapisana/);
  assert.deepEqual(draft.children.map(row => row.children[0].textContent), ['B', 'A']);
  assert.equal(notes(draft.children[1]).value, 'Niezapisana uwaga');
  assert.deepEqual(requests, [['/fixture/catalogue', 'GET'], ['/fixture/plans', 'GET']]);
  assert.equal(cleanup.length, 2);
  cleanup.forEach(fn => fn());
  assert.equal(blobs.size, 0);
});
