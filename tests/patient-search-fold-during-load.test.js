/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = src.indexOf(' function searchKey(');
const end = src.indexOf("\n search.addEventListener(", start);
assert.ok(start >= 0 && end > start);

test('the diacritic toggle updates a pending page locally and does not change displayed spelling', async () => {
    const node = () => ({children: [], replaceChildren() { this.children = []; }});
    const list = node(), search = {value: 'zolta proba', dataset: {}};
    const state = {value: 'active'}, prev = {}, next = {}, status = {};
    let change, respond;
    const calls = [];
    const fold = {checked: false, addEventListener(event, callback) {
        assert.equal(event, 'change');
        change = callback;
    }};
    const {load} = vm.runInNewContext(
        'let rows=[],offset=0,loadTicket=0,pageLoaded=false;' +
        src.slice(start, end) + '\n({load})', {
            list, search, state, prev, next, status, button() {},
            document: {getElementById(id) { return id === 'patient-search-fold' ? fold : null; }},
            el(parent, tag, text) {
                const child = {...node(), tag, text};
                parent.children.push(child);
                return child;
            },
            req(url) { calls.push(url); return new Promise(resolve => { respond = resolve; }); },
        });
    const waiting = load();
    fold.checked = true;
    change();
    assert.deepEqual(calls, ['?offset=0']);
    respond([
        {id: 'synthetic-active', givenName: 'Żółta', familyName: 'Próba', archived: false},
        {id: 'synthetic-archived', givenName: 'Żółta', familyName: 'Próba', archived: true},
    ]);
    await waiting;
    assert.equal(list.children.length, 1);
    assert.deepEqual(list.children[0].children.map(n => n.text), ['Żółta Próba', 'Aktywny']);

    search.value = 'proba zolta';
    change();
    assert.equal(list.children.length, 1);
    assert.deepEqual(list.children[0].children.map(n => n.text), ['Żółta Próba', 'Aktywny']);
    fold.checked = false;
    change();
    assert.deepEqual(list.children.map(n => n.text), ['Na tej stronie nie ma kartotek pasujących do filtrów.']);
    assert.deepEqual(calls, ['?offset=0']);
    assert.equal(status.textContent, 'Załadowano rekordy na stronie: 2');
});
