/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const first = source.indexOf(" form.addEventListener('submit'");
const last = source.indexOf('\n function closeMedical', first);
const fields = source.match(/ const fields=\[[^\n]+/);
const request = source.match(/ async function req\([^\n]+/);
assert.ok(first >= 0 && last > first && fields && request);

for (const code of [201, 422]) {
  test('new record has no revision in request; HTTP ' + code, async () => {
    let submit, resets = 0, reloads = 0, prevented = false;
    const calls = [];
    const button = { disabled: false };
    const values = { id:'', revision:'19', givenName:'Osoba testowa',
      familyName:'Próba', birthDate:'', phone:'', email:'' };
    const form = {
      elements:Object.fromEntries(Object.entries(values).map(([k,value]) => [k,{value}])),
      addEventListener(name, listener) { assert.equal(name, 'submit'); submit = listener; },
      querySelector() { return button; },
      reset() { resets++; },
    };
    const status = { textContent:'' };
    vm.runInNewContext(fields[0] + '\n' + request[0] + '\n' + source.slice(first,last), {
      api:'/synthetic/patient-list', form, status, OC:{ requestToken:'offline-fixture' },
      load: async () => { reloads++; },
      fetch:async (url, init) => {
        assert.equal(button.disabled, true);
        calls.push([url,init.method,JSON.parse(init.body)]);
        return { ok:code===201, status:code, json:async () => ({}) };
      },
    });
    await submit({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(button.disabled, false);
    assert.deepEqual(calls, [['/synthetic/patient-list','POST',{patient:{
      givenName:'Osoba testowa', familyName:'Próba', birthDate:'', phone:'', email:'',
    }}]]);
    assert.equal(resets, code===201 ? 1 : 0);
    assert.equal(reloads, code===201 ? 1 : 0);
    if (code===422) {
      assert.equal(status.textContent, 'Błąd HTTP 422');
      assert.equal(form.elements.givenName.value, values.givenName);
      assert.equal(form.elements.familyName.value, values.familyName);
    }
  });
}
