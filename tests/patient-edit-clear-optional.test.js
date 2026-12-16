/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = src.indexOf(" form.addEventListener('submit'");
const end = src.indexOf('\n function closeMedical', start);
const fields = src.match(/ const fields=\[[^\n]+/);
assert.ok(start >= 0 && end > start && fields);

test('clearing an optional field in an edit survives a rejected save and the next retry', async () => {
    const values = {
        id: 'fixture', revision: '7', givenName: 'Fikcyjna', familyName: 'Kartoteka',
        birthDate: '', phone: '', email: 'fixture@example.invalid', preferredName: '', preferredLanguage: '', preferredContact: '',
    };
    const elements = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, {value}]));
    const button = {disabled: false}, status = {textContent: ''}, calls = [];
    let submit, resets = 0, reloads = 0;
    const form = {
        elements, querySelector() { return button; },
        addEventListener(event, fn) { assert.equal(event, 'submit'); submit = fn; },
        reset() { resets++; },
    };
    vm.runInNewContext(fields[0] + '\n' + src.slice(start, end), {
        form, status,
        async req(url, method, body) {
            assert.equal(button.disabled, true);
            calls.push([url, method, JSON.parse(JSON.stringify(body))]);
            if (calls.length === 1) throw Error('Błąd HTTP 422');
            return {revision: 8};
        },
        async load() { reloads++; },
    });
    const event = {preventDefault() {}};
    await submit(event);
    assert.equal(status.textContent, 'Błąd HTTP 422');
    assert.equal(resets, 0);
    assert.equal(reloads, 0);
    assert.equal(button.disabled, false);
    assert.deepEqual(Object.fromEntries(Object.entries(elements).map(([k, el]) => [k, el.value])), values);
    await submit(event);
    const expected = ['/fixture', 'PUT', {revision: 7, patient: {
        givenName: 'Fikcyjna', familyName: 'Kartoteka',
        birthDate: '', phone: '', email: 'fixture@example.invalid', preferredName: '', preferredLanguage: '', preferredContact: '',
    }}];
    assert.deepEqual(calls, [expected, expected]);
    assert.equal(resets, 1);
    assert.equal(reloads, 1);
    assert.equal(status.textContent, 'Zapisano.');
});
