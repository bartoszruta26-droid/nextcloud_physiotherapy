/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n function closeMedical', start);
assert.ok(start >= 0 && end > start);

test('clearing an optional field survives a saved revision and a failed list refresh', async () => {
  const values = {id:{value:'fixture-card'}, revision:{value:'7'}, email:{value:'fixture@example.invalid'}};
  const button = {disabled:false}, status = {}, writes = [];
  let onSubmit, confirmWrite, failRefresh, resets=0, reads=0;
  const pendingWrite = new Promise(resolve => { confirmWrite=resolve; });
  const pendingRefresh = new Promise((_, reject) => { failRefresh=reject; });
  const form = {
    elements: values,
    addEventListener(_event, fn) { onSubmit=fn; },
    querySelector() { return button; },
    reset() { resets++; for (const field of Object.values(values)) field.value=''; },
  };
  vm.runInNewContext(source.slice(start,end), {
    form, status, fields:['email'],
    req: async (route, method, body) => {
      writes.push([route, method, body.revision, body.patient.email]);
      if (writes.length === 1) return pendingWrite;
    },
    load: () => ++reads === 1 ? pendingRefresh : Promise.resolve(),
  });
  const submit = () => onSubmit({preventDefault() {}});
  const initial = submit();
  values.email.value = '';
  confirmWrite();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(reads, 1);
  assert.equal(button.disabled, true);
  await submit();
  assert.deepEqual(writes, [['/fixture-card','PUT',7,'fixture@example.invalid']]);
  failRefresh(new Error('synthetic read error'));
  await initial;
  assert.equal(resets, 0);
  assert.equal(values.revision.value, '8');
  assert.equal(values.email.value, '');
  assert.equal(button.disabled, false);
  assert.match(status.textContent, /Zapisano wysłaną wersję i zachowano bieżący szkic/);

  await submit();
  assert.deepEqual(writes[1], ['/fixture-card','PUT',8,'']);
  assert.equal(resets, 1);
  assert.equal(reads, 2);
  assert.equal(status.textContent, 'Zapisano.');
});
