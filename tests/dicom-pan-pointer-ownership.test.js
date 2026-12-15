/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(" viewport.addEventListener('pointerdown'");
const end = source.indexOf(" viewport.addEventListener('wheel'", start);
assert.ok(start >= 0 && end > start);

test('a second pointer cannot replace an in-progress single-view drag', () => {
    const handlers = {}, captures = [];
    let stops = 0;
    const viewport = {scrollLeft:20, scrollTop:30,
      addEventListener(name, callback) { handlers[name]=callback; },
      setPointerCapture(id) { captures.push(id); },
    };
    vm.runInNewContext(`let image={fixture:true},drag=null;\n${source.slice(start,end)}`, {
      viewport, cine:{stop() { stops++; }},
    });
    const emit = (kind,id,x,y) => handlers[kind]({pointerId:id, clientX:x, clientY:y, button:0});
    emit('pointerdown', 1, 50, 60);
    emit('pointerdown', 2, 45, 50);
    emit('pointermove', 2, 10, 10);
    emit('pointercancel', 2, 10, 10);
    assert.deepEqual(captures,[1]);
    assert.deepEqual([viewport.scrollLeft, viewport.scrollTop, stops],[20,30,1]);
    emit('pointermove', 1, 40, 45);
    assert.deepEqual([viewport.scrollLeft, viewport.scrollTop],[30,45]);
    emit('pointerup', 1, 40, 45);
    emit('pointerdown', 3, 60, 75);
    emit('pointermove', 3, 55, 65);
    assert.deepEqual(captures,[1,3]);
    assert.deepEqual([viewport.scrollLeft, viewport.scrollTop, stops],[35,55,2]);
});
