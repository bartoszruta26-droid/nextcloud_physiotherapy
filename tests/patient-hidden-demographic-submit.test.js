/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(" form.addEventListener('submit'");
const end = source.indexOf('\n globalThis.PatientProgramSource', start);
const fields = source.match(/^ const fields=\[[^\n]+/m)?.[0];
assert.ok(start >= 0 && end > start && fields);

for (const mode of ['POST', 'PUT']) {
  test('hidden demographic form makes no request before an explicit visible ' + mode, async () => {
    const row = {
      id: mode === 'PUT' ? 'synthetic-row' : '', revision: '4',
      givenName: 'Fikcyjna', familyName: 'Próba', birthDate: '', phone: '',
      email: '', preferredName: '', preferredLanguage: '', preferredContact: '',
    };
    const calls = [], button = {disabled: false};
    const status = {textContent: 'Poprzedni komunikat'};
    let dispatch, queried = 0, reset = 0, reload = 0, prevented = 0;
    const form = {
      hidden: true,
      elements: Object.fromEntries(Object.entries(row).map(([k, value]) => [k, {value}])),
      addEventListener(name, fn) { assert.equal(name, 'submit'); dispatch = fn; },
      querySelector() { queried++; return button; },
      reset() { reset++; },
    };
    vm.runInNewContext(fields + '\n' + source.slice(start, end), {
      form, status,
      req(url, verb, body) {
        assert.equal(button.disabled, true);
        calls.push({url, verb, body: JSON.parse(JSON.stringify(body))});
        return Promise.resolve({});
      },
      load() { reload++; return Promise.resolve(); },
    });
    const submit = () => dispatch({preventDefault() { prevented++; }});
    await submit();
    assert.deepEqual(calls, []);
    assert.deepEqual([queried, reset, reload, prevented], [0, 0, 0, 1]);
    assert.equal(status.textContent, 'Poprzedni komunikat');
    assert.equal(form.elements.givenName.value, 'Fikcyjna');
    assert.equal(button.disabled, false);

    form.hidden = false;
    await submit();
    const {id, revision, ...patient} = row;
    assert.deepEqual(calls, [{url: id ? '/' + id : '', verb: mode,
      body: id ? {patient, revision: Number(revision)} : {patient}}]);
    assert.deepEqual([queried, reset, reload, prevented], [1, 1, 1, 2]);
    assert.equal(status.textContent, 'Zapisano.');
    assert.equal(button.disabled, false);
  });
}
