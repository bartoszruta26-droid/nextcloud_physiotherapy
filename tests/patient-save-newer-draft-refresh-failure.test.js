/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n function closeMedical', start);
assert.ok(start >= 0 && end > start);

test('a confirmed earlier save advances the newer draft even when the list cannot reload', async () => {
  const control = {disabled: false}, status = {textContent: ''}, calls = [];
  const elements = {id: {value: 'fixture 1'}, revision: {value: '7'}, givenName: {value: 'Stary szkic'}};
  let onSubmit, finish, resets = 0, reads = 0;
  const write = new Promise(resolve => { finish = resolve; });
  vm.runInNewContext(source.slice(start, end), {
    fields: ['givenName'], status,
    form: {
      elements,
      addEventListener(event, fn) { assert.equal(event, 'submit'); onSubmit = fn; },
      querySelector() { return control; },
      reset() { resets++; }
    },
    req(route, method, data) {
      calls.push([route, method, data.revision, data.patient.givenName]);
      return calls.length === 1 ? write : Promise.resolve({revision: 9});
    },
    async load() {
      reads++;
      if (reads === 1) throw new Error('Fikcyjny błąd listy');
    }
  });
  const submit = () => onSubmit({preventDefault() {}});
  const first = submit();
  assert.equal(control.disabled, true);
  elements.givenName.value = 'Nowszy szkic';
  finish({revision: 8});
  await first;

  assert.deepEqual(calls, [['/fixture%201', 'PUT', 7, 'Stary szkic']]);
  assert.equal(elements.givenName.value, 'Nowszy szkic');
  assert.equal(elements.revision.value, '8');
  assert.equal(resets, 0);
  assert.equal(control.disabled, false);
  assert.equal(status.textContent,
    'Zapisano wysłaną wersję i zachowano bieżący szkic, ale nie udało się odświeżyć listy.');

  await submit();
  assert.deepEqual(calls[1], ['/fixture%201', 'PUT', 8, 'Nowszy szkic']);
  assert.equal(calls.length, 2);
  assert.equal(resets, 1);
  assert.equal(status.textContent, 'Zapisano.');
});
