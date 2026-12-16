/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf("button(a,'Archiwizuj',async()=>");
const end = source.indexOf(");}else{button(a,'Przywróć'", start);
assert.ok(start >= 0 && end > start);
const handler = source.slice(start, end + 1);

for (const switched of [false, true]) {
 test('archive completion ' + (switched ? 'does not clear a different card' : 'clears the matching card only'), async () => {
  let complete, archive, resets = 0, closes = 0, refreshes = 0;
  const request = new Promise(resolve => { complete = resolve; });
  const calls = [];
  const id = {value: 'fixture-a'};
  const draft = {value: 'Fikcyjny szkic A'};
  const context = {
   r: {id: 'fixture-a', revision: 4, givenName: draft.value}, fields: ['givenName'], a: {},
   medicalPatient: {id: 'fixture-a'},
   form: {elements: {id, revision: {value:'4'}, givenName: draft}, reset(){resets++; id.value=''; draft.value='';}},
   confirm: () => true,
   req(url, method, data) { calls.push([url,method,data.revision]); return request; },
   closeMedical() { closes++; context.medicalPatient=null; },
   async load() { refreshes++; },
   button(_, label, callback) { assert.equal(label, 'Archiwizuj'); archive=callback; },
  };
  vm.runInNewContext(handler, context);
  const running = archive();
  assert.deepEqual(calls, [['/fixture-a/archive', 'POST', 4]]);
  if (switched) {
   id.value = 'fixture-b';
   draft.value = 'Fikcyjny szkic B';
   context.medicalPatient = {id: 'fixture-b'};
  }
  complete();
  await running;
  assert.equal(refreshes, 1);
  assert.equal(resets, switched ? 0 : 1);
  assert.equal(closes, switched ? 0 : 1);
  assert.equal(draft.value, switched ? 'Fikcyjny szkic B' : '');
  assert.equal(context.medicalPatient?.id ?? null, switched ? 'fixture-b' : null);
 });
}
