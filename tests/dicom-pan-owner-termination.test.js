/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const viewer = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = viewer.indexOf(" viewport.addEventListener('pointerdown'");
const end = viewer.indexOf(" viewport.addEventListener('wheel'", start);
assert.ok(start >= 0 && end > start);

for (const event of ['pointercancel','lostpointercapture']) {
  test(event + ' ends the active drag and lets a later drag begin from the current position', () => {
    const handlers = new Map(), captures = [];
    const viewport = {scrollLeft:20,scrollTop:30,
      addEventListener(name, handler) { handlers.set(name,handler); },
      setPointerCapture(id) { captures.push(id); }};
    let stops = 0;
    vm.runInNewContext(viewer.slice(start,end),{
      viewport, image:{}, drag:null, cine:{stop(){stops++;}}
    });
    const emit = (name,pointerId,clientX,clientY) => handlers.get(name)({pointerId,clientX,clientY,button:0});
    emit('pointerdown',11,50,60);
    emit('pointermove',11,45,55);
    emit(event,11,45,55);
    emit('pointermove',11,0,0);
    assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[25,35]);

    emit('pointerdown',12,32,40);
    emit('pointermove',12,30,37);
    assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[27,38]);
    assert.deepEqual(captures,[11,12]);
    assert.equal(stops,2);
  });
}
