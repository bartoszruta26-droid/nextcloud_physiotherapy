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
