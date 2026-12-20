/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const PhysioDicomCine = require('../apps/nextcloud_dicomplus/js/cine-core.js');

const source = fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(' function cineControls(){');
const end = source.indexOf('\n const cine=new', start);
const binding = source.match(/loop\.addEventListener\('change',cineControls\);/)?.[0];
assert.ok(start >= 0 && end > start && binding);

function fixture(count, index) {
    let focused, change;
    const node = () => ({disabled: false, focus() {focused = this;}});
    const cineStart = node(), cineStop = node(), fps = node(), viewport = node();
    const loop = {...node(), checked: false, addEventListener(type, fn) {
        assert.equal(type, 'change');
        change = fn;
    }};
    const context = vm.createContext({
        cineStart, cineStop, fps, viewport, loop, index, image: {},
        files: Array.from({length: count}, () => ({})), cine: {active: false},
        document: {get activeElement() {return focused;}}, PhysioDicomCine
    });
    const update = vm.runInContext(source.slice(start, end) + '\n' + binding + '\ncineControls', context);
    update();
    return {cineStart, cineStop, loop, fps, viewport, active: value => {context.cine.active = value; update();},
        focus: () => focused, toggle(value) {loop.checked = value; change();}};
}

test('loop allows CINE from the final frame without moving focus off its checkbox', () => {
    const view = fixture(2, 1);
    view.loop.focus();
    assert.equal(view.cineStart.disabled, true);
    view.toggle(true);
    assert.equal(view.cineStart.disabled, false);
    assert.equal(view.focus(), view.loop);
    view.cineStart.focus();
    view.active(true);
    assert.equal(view.focus(), view.cineStop);
    assert.equal(view.loop.disabled, true);
    assert.equal(view.fps.disabled, true);
    view.active(false);
    assert.equal(view.focus(), view.cineStart);
    assert.equal(view.loop.disabled, false);
    view.loop.focus();
    view.toggle(false);
    assert.equal(view.cineStart.disabled, true);
    assert.equal(view.focus(), view.loop);
});

test('enabling loop never makes a single frame playable', () => {
    const view = fixture(1, 0);
    view.loop.focus();
    view.toggle(true);
    assert.equal(view.cineStart.disabled, true);
    assert.equal(view.cineStop.disabled, true);
    assert.equal(view.focus(), view.loop);
});
