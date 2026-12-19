'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" mf.addEventListener('submit',async e=>{");
const end = source.indexOf(' const historySelect=', start);
assert.ok(start >= 0 && end > start, 'find actual medical submit handler');

function fixture(failure) {
  const patient = { id: 'fixture-only', revision: 7 };
  const submit = { disabled: false };
  const status = { textContent: '' };
  const calls = [];
  const form = {
    elements: { kind: { value: 'visit' }, eventDate: { value: '2026-06-01' }, body: { value: 'Fikcyjny szkic' } },
    querySelector: () => submit,
    addEventListener: (name, callback) => {
      assert.equal(name, 'submit');
      form.send = () => callback({ preventDefault() {} });
    }
  };
  vm.runInNewContext(source.slice(start, end), {
    medicalPatient: patient, mf: form, ms: status,
    readDetails: () => ({}),
    async req(path, method, { revision }) {
      calls.push([method, path, revision]);
      if (failure === 'write') throw Error('Błąd HTTP 409');
      return { revision: 8 };
    },
    clearBodyHistory() {},
    clearHistory: () => calls.push('clear history'),
    clearAudit: () => calls.push('clear audit'),
    resetEntry: () => { calls.push('reset'); form.elements.body.value = ''; },
    async loadMedical(offset) {
      calls.push(['refresh record', offset]);
      if (failure === 'record') throw Error('fixture read failure');
    },
    async load() {
      calls.push('refresh list');
      if (failure === 'list') throw Error('fixture list failure');
    }
  });
  return { patient, submit, status, calls, form };
}

for (const failure of ['record', 'list']) {
  test('confirmed write remains confirmed after ' + failure + ' refresh fails', async () => {
    const f = fixture(failure);
    await f.form.send();
    assert.equal(f.patient.revision, 8);
    assert.equal(f.form.elements.body.value, '');
    assert.equal(f.submit.disabled, false);
    assert.equal(f.status.textContent, 'Dodano wpis, ale nie udało się odświeżyć dokumentacji.');
    const expected = [['POST', '/fixture-only/medical', 7], 'clear history', 'clear audit', 'reset', ['refresh record', 0]];
    if (failure === 'list') expected.push('refresh list');
    assert.deepEqual(f.calls, expected);
  });
}

test('write conflict preserves revision and draft without refreshing', async () => {
  const f = fixture('write');
  await f.form.send();
  assert.equal(f.patient.revision, 7);
  assert.equal(f.form.elements.body.value, 'Fikcyjny szkic');
  assert.equal(f.submit.disabled, false);
  assert.match(f.status.textContent, /409/);
  assert.doesNotMatch(f.status.textContent, /Dodano/);
  assert.deepEqual(f.calls, [['POST', '/fixture-only/medical', 7]]);
});
