/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const core = require('../js/plan-player-core.js');
const source = fs.readFileSync(require.resolve('../js/plan-player.js'), 'utf8');

function fixture() {
    const nodes = new Map(), pending = new Map();
    const document = {hidden: false, activeElement: null, addEventListener() {},
        createElement: () => ({}), getElementById(id) {
            if (!nodes.has(id)) nodes.set(id, {
                checked: false, disabled: false, hidden: true, textContent: '', selectedIndex: -1,
                options: [], contains: () => false, focus() { document.activeElement = this; },
                replaceChildren() { this.options = []; this.selectedIndex = -1; },
                appendChild(option) { this.options.push(option); },
                addEventListener(type, fn) { this[type] = fn; },
            });
            return nodes.get(id);
        }};
    const window = {addEventListener() {}};
    let now = 0, serial = 0;
    vm.runInNewContext(source, {
        document, window, PhysioPlanPlayer: core, performance: {now: () => now},
        setInterval(fn) { pending.set(++serial, fn); return serial; },
        clearInterval(id) { pending.delete(id); },
    });
    const get = id => document.getElementById('physio-player-' + id);
    window.PhysioPlayerUI.open({items: [
        {title: 'Próba', section: 'A', sets: 2, durationSeconds: 5, restSeconds: 2},
        {title: 'Próba', section: 'B', durationSeconds: 7},
    ]});
    return {get, pending, document, elapse(ms) { now += ms; for (const fn of pending.values()) fn(); }};
}

test('exercise selector keeps repeated titles distinct and a jump stops the old countdown', () => {
    const {get, pending, document, elapse} = fixture();
    const choice = get('exercise');
    assert.deepEqual(choice.options.map(option => option.value), ['0', '1']);
    get('start').click();
    elapse(1000);
    assert.equal(get('clock').textContent, '0:04');
    assert.equal(pending.size, 1);
    const oldTick = [...pending.values()][0];
    choice.selectedIndex = 1;
    choice.change();
    get('jump').click();
    assert.equal(pending.size, 0);
    assert.equal(choice.selectedIndex, 1);
    assert.match(get('detail').textContent, /^B\nSeria 1 \/ 1/);
    assert.match(get('status').textContent, /Gotowe do rozpoczęcia/);
    assert.equal(get('clock').textContent, '0:07');
    assert.equal(document.activeElement, get('title'));
    elapse(12000);
    oldTick();
    assert.equal(get('clock').textContent, '0:07');
});

test('selector describes the preceding exercise during each interposed rest', () => {
    const {get} = fixture();
    const choice = get('exercise');
    get('next').click();
    assert.equal(get('title').textContent, 'Odpoczynek');
    assert.equal(choice.selectedIndex, 0);
    get('next').click();
    assert.match(get('detail').textContent, /^A\nSeria 2 \/ 2/);
    get('next').click();
    assert.equal(get('title').textContent, 'Odpoczynek');
    assert.equal(choice.selectedIndex, 0);
    get('next').click();
    assert.match(get('detail').textContent, /^B\nSeria 1 \/ 1/);
    assert.equal(choice.selectedIndex, 1);
});

test('finished player clears the selector and can return to the last exercise', () => {
    const {get, pending, document} = fixture();
    for (let i = 0; i < 5; i++) get('next').click();
    const choice = get('exercise');
    assert.equal(choice.selectedIndex, -1);
    assert.equal(get('jump').disabled, true);
    assert.equal(get('forward-item').disabled, true);
    assert.equal(get('back-item').disabled, false);
    get('back-item').click();
    assert.equal(choice.selectedIndex, 1);
    assert.match(get('detail').textContent, /^B\nSeria 1 \/ 1/);
    assert.match(get('status').textContent, /Gotowe do rozpoczęcia/);
    assert.equal(pending.size, 0);
    assert.equal(document.activeElement, get('title'));
});

test('clearing an exercise choice preserves playback and still allows a later jump', () => {
    const {get, pending, document, elapse} = fixture();
    const choice = get('exercise');
    get('start').click();
    elapse(1000);
    const [handle] = pending.keys();
    choice.focus();
    choice.selectedIndex = -1;
    choice.change();
    assert.equal(get('jump').disabled, true);
    // Even a queued invocation of the old control cannot stop the countdown.
    get('jump').click();
    assert.deepEqual([...pending.keys()], [handle]);
    assert.equal(document.activeElement, choice);
    assert.equal(get('clock').textContent, '0:04');
    elapse(1000);
    assert.equal(get('clock').textContent, '0:03');
    choice.selectedIndex = 1;
    choice.change();
    assert.equal(get('jump').disabled, false);
    assert.deepEqual([...pending.keys()], [handle], 'choice alone does not navigate');
    get('jump').click();
    assert.equal(pending.size, 0);
    assert.equal(get('clock').textContent, '0:07');
    assert.equal(document.activeElement, get('title'));
});
