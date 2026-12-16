/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const test = require('node:test');
const {runInNewContext} = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' async function loadMedical(');
const end = source.indexOf(' mf.elements.kind.addEventListener', start);
assert.ok(start >= 0 && end > start);

test('filter can hide a full medical page without disabling Next or fetching again', async () => {
 const offsets = [];
 const handlers = {};
 const makeEntry = (kind, i) => ({
  kind, id: 'fixture-' + i, eventDate: '2026-01-01', createdAt: 1767225600,
  sequence: i + 1, body: 'Fikcyjny wpis'
 });
 const state = {
  medicalPatient: {id: 'demo', archived: false}, medicalTicket: 0,
  medicalOffset: 0, medicalRows: [], mp: {disabled: true}, mn: {disabled: true},
  medicalFilter: {value: '', addEventListener: (name, fn) => { handlers[name] = fn; }},
  ml: {children: [], replaceChildren(){ this.children = []; }}, ms: {},
  detailFields: {}, button(){},
  el(parent, tag, text) {
   const child = {tag, text, children: []};
   parent.children.push(child);
   return child;
  },
  async req(path) {
   offsets.push(path);
   if (path === '/demo/medical?offset=0') {
    return Array.from({length: 50}, (_, i) => makeEntry('visit', i));
   }
   assert.equal(path, '/demo/medical?offset=50');
   return [makeEntry('assessment', 50)];
  }
 };
 const loadMedical = runInNewContext(source.slice(start, end) + '\nloadMedical;', state);
 await loadMedical(0);
 assert.equal(state.ml.children.length, 50);
 assert.equal(state.mn.disabled, false);
 state.medicalFilter.value = 'assessment';
 handlers.change();
 assert.equal(state.ml.children.length, 0);
 assert.equal(state.ms.textContent, 'Widoczne wpisy: 0 / 50 na stronie');
 assert.deepEqual(offsets, ['/demo/medical?offset=0']);
 assert.equal(state.mn.disabled, false);

 await loadMedical(50);
 assert.equal(state.medicalFilter.value, 'assessment');
 assert.equal(state.ml.children.length, 1);
 assert.equal(state.ml.children[0].children[0].text, 'Ocena · 2026-01-01');
 assert.equal(state.ms.textContent, 'Widoczne wpisy: 1 / 1 na stronie');
 assert.equal(state.mp.disabled, false);
 assert.equal(state.mn.disabled, true);
 assert.deepEqual(offsets, ['/demo/medical?offset=0', '/demo/medical?offset=50']);
});
