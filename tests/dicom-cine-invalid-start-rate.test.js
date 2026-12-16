/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { Cine } = require('../apps/nextcloud_dicomplus/js/cine-core.js');

for (const fps of [0, 11, 2.5, NaN, '5']) {
  test('invalid CINE rate has no side effects while stopped: ' + String(fps), async () => {
    const scheduled = [], states = [];
    let frames = 0;
    const cine = new Cine({
      schedule(fn, delay) { scheduled.push({fn, delay}); return scheduled.length; },
      cancel() { assert.fail('no pending timer to cancel'); },
      step() { frames++; return false; },
      onState(state) { states.push(state); },
    });

    assert.throws(() => cine.start(fps), /FPS/);
    assert.equal(cine.active, false);
    assert.equal(cine.timer, null);
    assert.deepEqual(scheduled, []);
    assert.deepEqual(states, []);
    assert.equal(frames, 0);

    assert.equal(cine.start(5), true);
    assert.deepEqual(scheduled.map(entry => entry.delay), [200]);
    await scheduled[0].fn();
    assert.equal(frames, 1);
    assert.equal(cine.active, false);
    assert.deepEqual(states, [true, false]);
  });
}

for (const pending of [false, true]) {
  test('invalid duplicate start leaves the active CINE timer alone: ' + pending, async () => {
    const scheduled = [], states = [], cancellations = [];
    let finish, frames = 0;
    const cine = new Cine({
      schedule(fn, delay) { scheduled.push({fn, delay}); return scheduled.length; },
      cancel(handle) { cancellations.push(handle); },
      step() { frames++; return new Promise(resolve => { finish = resolve; }); },
      onState(state) { states.push(state); },
    });
    assert.equal(cine.start(5), true);
    let activeFrame = pending ? scheduled[0].fn() : null;
    const originalTimer = cine.timer;
    const originalGeneration = cine.generation;

    for (const rate of [0, 11, 2.5, NaN, '5']) assert.equal(cine.start(rate), false);
    assert.equal(cine.active, true);
    assert.equal(cine.generation, originalGeneration);
    assert.equal(cine.timer, originalTimer);
    assert.deepEqual(scheduled.map(entry => entry.delay), [200]);
    assert.deepEqual(cancellations, []);
    assert.deepEqual(states, [true]);

    activeFrame ??= scheduled[0].fn();
    finish(true);
    await activeFrame;
    assert.equal(frames, 1);
    assert.deepEqual(scheduled.map(entry => entry.delay), [200, 200]);
    const finalFrame = scheduled[1].fn();
    finish(false);
    await finalFrame;
    assert.equal(frames, 2);
    assert.equal(cine.active, false);
    assert.deepEqual(states, [true, false]);
  });
}
