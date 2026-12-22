/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Cine} = require('../apps/nextcloud_dicomplus/js/cine-core.js');
test('a queued callback whose cancellation failed cannot consume a replacement clock', async () => {
 const callbacks = [], delays = [], cancellations = [], states = [];
 let steps = 0;
 const cine = new Cine({
  schedule(callback, delay) { callbacks.push(callback); delays.push(delay); return callbacks.length - 1; },
  cancel(handle) { cancellations.push(handle); throw Error('synthetic cancellation failure'); },
  step() { return ++steps < 2; },
  onState(value) { states.push(value); },
 });
 assert.equal(cine.start(5), true);
 cine.stop();
 assert.equal(cine.start(10), true);
 const current = cine.timer;
 await callbacks[0]();
 assert.equal(steps, 0); assert.equal(cine.active, true); assert.equal(cine.timer, current);
 assert.deepEqual(delays, [200, 100]); assert.deepEqual(cancellations, [0]);
 assert.deepEqual(states, [true, false, true]);
 await callbacks[current]();
 assert.equal(steps, 1); assert.deepEqual(delays, [200, 100, 100]);
 await callbacks[cine.timer]();
 assert.equal(steps, 2); assert.equal(cine.active, false); assert.equal(cine.timer, null);
 assert.deepEqual(states, [true, false, true, false]);
});
