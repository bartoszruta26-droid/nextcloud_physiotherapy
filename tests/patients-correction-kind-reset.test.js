/* SPDX-License-Identifier: MIT */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = src.indexOf(" mf.elements.kind.addEventListener('change'");
const end = src.indexOf(" document.getElementById('medical-close')", start);
assert.ok(start >= 0 && end > start);

test('switching away from correction clears the old target before showing fields', () => {
    let handler;
    const elements = {
        kind: {value:'correction', addEventListener(type, cb) { assert.equal(type, 'change'); handler = cb; }},
        corrects: {value:'synthetic-entry'},
    };
    const seen = [];
    vm.runInNewContext(src.slice(start, end), {
        mf: {elements},
        renderDetailInputs() { seen.push([elements.kind.value, elements.corrects.value]); },
    });
    handler();
    elements.kind.value = 'visit';
    handler();
    elements.kind.value = 'correction';
    handler();
    assert.deepEqual(seen, [
        ['correction', 'synthetic-entry'], ['visit', ''], ['correction', ''],
    ]);
    assert.equal(elements.corrects.value, '');
});
