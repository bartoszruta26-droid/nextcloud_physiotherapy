/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioPlanPlayer = require('../js/plan-player-core.js');
const script = fs.readFileSync(path.join(__dirname, '../js/plan-player.js'), 'utf8');

test('replacing a running plan resets the displayed clock without starting another', () => {
    const nodes = new Map(), intervals = new Map();
    let now = 0, nextId = 0;
    const root = {hidden: true, contains: () => false};
    const document = {addEventListener() {}, getElementById(id) {
        if (id === 'physio-plan-player') return root;
        if (!nodes.has(id)) nodes.set(id, {
            checked: false, addEventListener(event, fn) { this[event] = fn; }, focus() {},
        });
        return nodes.get(id);
    }};
    const window = {addEventListener() {}};
    vm.runInNewContext(script, {
        document, window, PhysioPlanPlayer, performance: {now: () => now},
        setInterval(fn) { intervals.set(++nextId, fn); return nextId; },
        clearInterval(id) { assert.equal(intervals.delete(id), true); },
    });
    const get = id => document.getElementById('physio-player-' + id);
    const plan = (title, durationSeconds) => ({items: [{title, durationSeconds}]});
    window.PhysioPlayerUI.open(plan('Fikcyjny A', 5));
    get('start').click();
    assert.equal(intervals.size, 1);
    now = 2_500;
    [...intervals.values()][0]();
    assert.equal(get('clock').textContent, '0:03');

    window.PhysioPlayerUI.open(plan('Fikcyjny B', 8));
    assert.equal(intervals.size, 0);
    assert.equal(get('title').textContent, 'Fikcyjny B');
    assert.equal(get('clock').textContent, '0:08');
    assert.equal(get('start').disabled, false);
    now = 9_000;
    get('start').click();
    assert.deepEqual([...intervals.keys()], [2]);
    now = 16_999;
    intervals.get(2)();
    assert.equal(get('clock').textContent, '0:01');
    now = 17_000;
    intervals.get(2)();
    assert.equal(intervals.size, 0);
    assert.match(get('status').textContent, /Czas minął/);
});
