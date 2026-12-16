/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const PhysioPlanText = require('../js/plan-text.js');

const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const start = source.indexOf(' function downloadText(plan)');
const end = source.indexOf(' function download(plan)', start);
assert.ok(start >= 0 && end > start);

function fixture() {
    const status = {textContent: 'Stan sprzed próby'};
    const effects = {confirmations: 0, urls: [], revoked: [], clicks: 0, timers: []};
    const run = vm.runInNewContext(source.slice(start, end) + '\ndownloadText', {
        confirm() { effects.confirmations++; return true; },
        status, PhysioPlanText, Blob,
        URL: {
            createObjectURL(blob) {
                effects.urls.push(blob);
                return 'blob:synthetic';
            },
            revokeObjectURL(url) { effects.revoked.push(url); },
        },
        document: {
            createElement(tag) {
                assert.equal(tag, 'a');
                return {click() { effects.clicks++; }};
            },
        },
        setTimeout(fn) { effects.timers.push(fn); },
    });
    return {run, status, effects};
}

const goodItem = {title: 'Pozycja A'};
for (const [label, badItem] of [['blank title', {title: ' \t '}], ['missing position', null]]) {
    test('TXT does not create a partial download after a ' + label, async () => {
        const {run, status, effects} = fixture();
        const invalid = {title: 'Próba', items: [goodItem, badItem]};
        assert.throws(() => run(invalid), /Brak nazwy pozycji/);
        assert.equal(effects.confirmations, 1);
        assert.deepEqual(effects.urls, []);
        assert.equal(effects.clicks, 0);
        assert.deepEqual(effects.timers, []);
        assert.equal(status.textContent, 'Stan sprzed próby');

        run({title: 'Próba', items: [goodItem, {title: 'Pozycja B'}]});
        assert.equal(effects.confirmations, 2);
        assert.equal(effects.urls.length, 1);
        assert.equal(await effects.urls[0].text(), 'Próba\n\n1. Pozycja A\n\n2. Pozycja B\n');
        assert.equal(effects.clicks, 1);
        assert.equal(effects.timers.length, 1);
        effects.timers[0]();
        assert.deepEqual(effects.revoked, ['blob:synthetic']);
    });
}
