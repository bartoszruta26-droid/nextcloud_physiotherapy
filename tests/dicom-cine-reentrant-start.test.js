/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Cine} = require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('a synchronous replacement from the start callback owns the only timer', async () => {
 const timers = new Map();
 const states = [];
 const scheduledDelays = [];
 let nextId = 0;
 let steps = 0;
 let replace = true;
 const cine = new Cine({
  schedule(callback, delay) {
   const id = ++nextId;
   scheduledDelays.push(delay);
   timers.set(id, callback);
   return id;
  },
  cancel(id) { timers.delete(id); },
  step() { steps++; return false; },
  onState(active) {
   states.push(active);
   if (active && replace) {
    replace = false;
    cine.stop();
    assert.equal(cine.start(10), true);
   }
  },
 });
 assert.equal(cine.start(5), true);
 assert.equal(cine.active, true);
 assert.deepEqual(states, [true, false, true]);
 assert.deepEqual(scheduledDelays, [100]);
 assert.deepEqual([...timers.keys()], [cine.timer]);
 const callback = timers.get(cine.timer);
 timers.delete(cine.timer);
 await callback();
 assert.equal(steps, 1);
 assert.equal(cine.active, false);
 assert.equal(cine.timer, null);
 assert.equal(timers.size, 0);
 assert.deepEqual(states, [true, false, true, false]);
});
