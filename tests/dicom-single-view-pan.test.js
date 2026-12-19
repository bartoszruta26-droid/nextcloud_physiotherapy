/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const first = source.indexOf(" viewport.addEventListener('pointerdown'");
const last = source.indexOf(" viewport.addEventListener('wheel'", first);
assert.ok(first >= 0 && last > first);

function fixture({refuseFirst=false}={}) {
  const handlers = new Map();
  const captures = [];
  let stops = 0;
  const viewport = {
    scrollLeft: 120, scrollTop: 80,
    addEventListener(name, handler) { handlers.set(name,handler); },
    setPointerCapture(id) {
      captures.push(id);
      if(refuseFirst&&captures.length===1)throw new DOMException('Pointer no longer active','NotFoundError');
    },
  };
  vm.runInNewContext("let drag=null; const image={};\n" + source.slice(first,last), {
    viewport, DOMException, cine:{ stop() { stops++; } },
  });
  const emit = (name,pointerId,clientX,clientY,button=0) =>
    handlers.get(name)({pointerId,clientX,clientY,button});
  return { emit, captures, snapshot:() => [viewport.scrollLeft,viewport.scrollTop,stops] };
}

for (const termination of ['pointerup','pointercancel','lostpointercapture']) {
  test(termination + ' ends only the matching pan gesture', () => {
    const p = fixture();
    p.emit('pointerdown',7,30,20,2);
    assert.deepEqual(p.captures,[]);
    p.emit('pointerdown',7,30,20);
    p.emit('pointermove',8,12,8);
    p.emit(termination,8);
    assert.deepEqual(p.snapshot(),[120,80,1]);
    p.emit('pointermove',7,20,10);
    assert.deepEqual(p.snapshot(),[130,90,1]);
    p.emit(termination,7);
    p.emit('pointermove',7,40,30);
    assert.deepEqual(p.snapshot(),[130,90,1]);
    p.emit('pointerdown',9,50,20);
    p.emit('pointermove',9,70,18);
    assert.deepEqual(p.snapshot(),[110,92,2]);
    assert.deepEqual(p.captures,[7,9]);
  });
}

test('an expired pointer cannot stop playback or trap the next drag', () => {
  const p = fixture({refuseFirst:true});
  assert.doesNotThrow(() => p.emit('pointerdown',7,30,20));
  p.emit('pointermove',7,20,10);
  assert.deepEqual(p.snapshot(),[120,80,0]);
  p.emit('pointerdown',9,50,20);
  p.emit('pointermove',9,70,18);
  assert.deepEqual(p.snapshot(),[100,82,1]);
  assert.deepEqual(p.captures,[7,9]);
});
