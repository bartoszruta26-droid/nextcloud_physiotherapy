/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const stack = require('../apps/nextcloud_dicomplus/js/stack-navigation.js');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = src.indexOf(" viewport.addEventListener('keydown'");
const end = src.indexOf(" viewport.addEventListener('pointerdown'", start);
assert.ok(start >= 0 && end > start);

function mock(image = {}) {
    let handler;
    const actions = [];
    const viewport = {addEventListener(type, cb) { assert.equal(type, 'keydown'); handler = cb; }};
    vm.runInNewContext('const scale=1;\n' + src.slice(start, end), {
        viewport, image, PhysioDicomStack: stack,
        cine: {stop() { actions.push('stop'); }},
        setScale(value) { actions.push(value); },
        go(action) { actions.push(action); },
    });
    return {actions, fire(key, overrides = {}) {
        let prevented = false;
        handler({target: viewport, key, preventDefault() { prevented = true; }, ...overrides});
        return prevented;
    }};
}

test('a shifted plus can zoom the focused viewport; minus remains separate', () => {
    const h = mock();
    assert.equal(h.fire('+', {shiftKey: true}), true);
    assert.equal(h.fire('-'), true);
    assert.deepEqual(h.actions, ['stop', 1.2, 'stop', 1 / 1.2]);
});

test('modified or already handled zoom commands are not intercepted', () => {
    const h = mock();
    for (const flags of [
        {ctrlKey: true}, {metaKey: true}, {altKey: true}, {isComposing: true},
        {defaultPrevented: true}, {target: {id: 'synthetic-child-control'}},
    ]) {
        assert.equal(h.fire('+', flags), false);
        assert.equal(h.fire('-', flags), false);
    }
    assert.deepEqual(h.actions, []);
    assert.equal(h.fire('ArrowRight'), true);
    assert.deepEqual(h.actions, ['next']);
});

test('empty focused viewport does not intercept zoom or touch playback', () => {
    const h = mock(null);
    assert.equal(h.fire('+', {shiftKey: true}), false);
    assert.equal(h.fire('-'), false);
    assert.deepEqual(h.actions, []);
});
