/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'), 'utf8');
const sections = [
 [" function closeMedical()", "\n function appendMotionReport("],
 [" async function loadMedical(", "\n function renderMedical("],
].map(([start, end]) => {
 const i = source.indexOf(start), j = source.indexOf(end, i);
 assert.ok(i >= 0 && j > i);
 return source.slice(i, j);
});

function pane() {
 const requests = [], frames = [];
 const context = {
  medicalPatient:{id:'fixture'}, medicalTicket:0, medicalOffset:0, medicalRows:[],
  medical:{hidden:false}, medicalFilter:{value:'visit'}, mf:{reset(){}},
  mp:{disabled:false}, mn:{disabled:false}, mt:{textContent:'Fikcyjna karta'}, ms:{textContent:''},
  detailBox:{replaceChildren(){}}, ml:{replaceChildren(){}},
  clearBodyHistory(){}, clearHistory(){}, clearAudit(){},
  req(url) {
   return new Promise((resolve, reject) => requests.push({url, resolve, reject}));
  },
  renderMedical(){frames.push(Array.from(context.medicalRows, row => row.id));},
 };
 vm.runInNewContext(sections.join('\n') + '\nthis.close=closeMedical; this.load=loadMedical;', context);
 return {context, requests, frames, reopen() {
  context.medicalPatient = {id:'fixture'}; context.medical.hidden = false;
 }};
}

test('a late successful page cannot repopulate closed documentation', async () => {
 const v = pane(), pending = v.context.load(50);
 assert.equal(v.requests[0].url, '/fixture/medical?offset=50');
 v.context.close();
 v.requests[0].resolve(Array.from({length:50}, () => ({id:'stale-synthetic'})));
 await pending;
 assert.equal(v.context.medical.hidden, true);
 assert.equal(v.context.medicalOffset, 0);
 assert.equal(v.context.medicalRows.length, 0);
 assert.deepEqual(v.frames, []);
 assert.equal(v.context.mp.disabled, true);
 assert.equal(v.context.mn.disabled, true);
});

for (const outcome of ['success','failure']) {
 test('a stale ' + outcome + ' does not replace a newer read of the same reopened card', async () => {
  const v = pane(), old = v.context.load(50);
  v.context.close();
  v.reopen();
  const current = v.context.load(0);
  v.requests[1].resolve([{id:'current-synthetic'}]);
  await current;
  if (outcome === 'success') v.requests[0].resolve([{id:'stale-synthetic'}]);
  else v.requests[0].reject(Error('synthetic old read failure'));
  await old;
  assert.deepEqual(v.frames, [['current-synthetic']]);
  assert.equal(v.context.medicalOffset, 0);
  assert.equal(v.context.medicalRows[0].id, 'current-synthetic');
 });
}
