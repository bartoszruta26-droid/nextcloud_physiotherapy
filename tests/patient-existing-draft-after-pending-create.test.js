/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n globalThis.PatientProgramSource', start);
const fields = source.match(/ const fields=\[[^\n]+/);
assert.ok(start >= 0 && end > start && fields);

for (const success of [true, false]) {
  test('an existing card with identical visible fields survives a pending create: ' + success, async () => {
    const staticValues = {givenName: 'Fikcyjna', familyName: 'Kartoteka', birthDate: '',
      phone: '', email: '', preferredName: '', preferredLanguage: '', preferredContact: ''};
    const values = {id: '', revision: '', ...staticValues};
    const button = {disabled: false}, status = {textContent: ''};
    let submit, finish, refuse, requests = [], loads = 0, resets = 0;
    const form = {
      elements: Object.fromEntries(Object.entries(values).map(([k, value]) => [k, {value}])),
      reset() { resets++; },
      querySelector() { return button; },
      addEventListener(name, fn) { assert.equal(name, 'submit'); submit = fn; },
    };
    vm.runInNewContext(fields[0] + '\n' + source.slice(start, end), {
      form, status, load: async () => { loads++; },
      req(url, method, data) {
        requests.push([url, method, JSON.parse(JSON.stringify(data))]);
        if (requests.length > 1) return Promise.resolve({});
        return new Promise((ok, no) => { finish = ok; refuse = no; });
      },
    });

    const fire = () => submit({preventDefault() {}});
    const pending = fire();
    assert.deepEqual(requests, [['', 'POST', {patient: staticValues}]]);
    assert.equal(button.disabled, true);
    // Simulate selecting an existing fixture with the same displayed values.
    form.elements.id.value = 'fixture-b';
    form.elements.revision.value = '7';
    if (success) finish({});
    else refuse(Error('Błąd HTTP 422'));
    await pending;

    assert.equal(button.disabled, false);
    assert.equal(resets, 0);
    assert.equal(loads, success ? 1 : 0);
    assert.equal(status.textContent, success
      ? 'Zapisano wysłaną wersję. Bieżący szkic pozostał bez zmian.' : 'Błąd HTTP 422');
    assert.equal(form.elements.id.value, 'fixture-b');
    assert.equal(form.elements.revision.value, '7');
    await fire();
    assert.deepEqual(requests[1], ['/fixture-b', 'PUT', {patient: staticValues, revision: 7}]);
    assert.equal(resets, 1);
  });
}
