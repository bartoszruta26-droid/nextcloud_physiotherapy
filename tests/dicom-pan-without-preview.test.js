/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(" viewport.addEventListener('pointerdown'");
const end = source.indexOf(" viewport.addEventListener('wheel'", start);
assert.ok(start >= 0 && end > start);

test('a gesture begun without a preview is ignored, even when a preview then arrives', () => {
    const handlers = {}, captures = [];
    let stops = 0;
    const viewport = { scrollLeft: 20, scrollTop: 30,
        addEventListener(name, callback) { handlers[name] = callback; },
        setPointerCapture(id) { captures.push(id); } };
    const setImage = vm.runInNewContext(`
        let image=null, drag=null;
        ${source.slice(start, end)}
        (value) => { image = value; }
    `, {viewport, cine: {stop() { stops++; }}});
    const emit = (kind, id, x, y) => handlers[kind]({
        pointerId: id, clientX: x, clientY: y, button: 0,
    });
    emit('pointerdown', 1, 50, 60);
    assert.deepEqual(captures, []);
    assert.equal(stops, 0);
    setImage({fixture: true});
    emit('pointermove', 1, 40, 45);
    assert.deepEqual([viewport.scrollLeft, viewport.scrollTop], [20, 30]);
    emit('pointerup', 1, 40, 45);
    emit('pointerdown', 2, 45, 50);
    emit('pointermove', 2, 40, 42);
    assert.deepEqual(captures, [2]);
    assert.deepEqual([viewport.scrollLeft, viewport.scrollTop, stops], [25, 38, 1]);
});
