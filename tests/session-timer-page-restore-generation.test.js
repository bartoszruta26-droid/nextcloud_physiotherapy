/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/session-timer.js'), 'utf8');

test('restoring an expired page and starting over isolates the old queued tick', () => {
    let now = 0;
    let handle = 0;
    const queued = [];
    const active = new Map();
    const actions = new Map();
    const events = new Map();
    const input = { value: '2' };
    const output = { textContent: '' };
    const root = { querySelector(selector) {
        if (selector === 'input') return input;
        if (selector === 'output') return output;
        return { addEventListener(_name, listener) { actions.set(selector, listener); } };
    } };
    vm.runInNewContext(source, {
        document: { getElementById: () => root, addEventListener() {} },
        addEventListener(name, listener) { events.set(name, listener); },
        performance: { now: () => now },
        setInterval(listener) {
            active.set(handle, listener);
            queued.push(listener);
            return handle++;
        },
        clearInterval(id) { active.delete(id); },
    });
    actions.get('[data-start]')();
    now = 2000;
    events.get('pageshow')({ persisted: true });
    assert.equal(output.textContent, '0:00');
    assert.equal(active.size, 0);
    input.value = '3';
    actions.get('[data-start]')();
    assert.equal(output.textContent, '0:03');
    now = 5000;
    queued[0]();
    assert.equal(output.textContent, '0:03', 'old tick must not complete the new countdown');
    assert.equal(active.size, 1, 'old tick must not clear the new handle');
    queued[1]();
    assert.equal(output.textContent, '0:00');
    assert.equal(active.size, 0);
});
