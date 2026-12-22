/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Cine} = require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('an explicit restart recovers from a failed reschedule without replaying the old tick', async () => {
    const callbacks = [], states = [], delays = [];
    let attempts = 0, steps = 0;
    const cine = new Cine({
        schedule(callback, delay) {
            delays.push(delay);
            if (++attempts === 2) throw Error('temporary synthetic scheduler failure');
            return callbacks.push(callback) - 1;
        },
        cancel() {},
        step() { return ++steps === 1; },
        onState(active) { states.push(active); },
    });
    assert.equal(cine.start(5), true);
    const stale = callbacks[0];
    await stale();
    assert.equal(cine.active, false);
    assert.equal(cine.timer, null);
    assert.deepEqual(states, [true, false]);

    assert.equal(cine.start(2), true);
    assert.deepEqual(delays, [200, 200, 500]);
    assert.equal(callbacks.length, 2);
    await stale();
    assert.equal(steps, 1, 'stale tick must not step');
    assert.equal(cine.timer, 1);
    assert.equal(cine.active, true);
    await callbacks[1]();
    assert.equal(steps, 2);
    assert.deepEqual(states, [true, false, true, false]);
    assert.equal(cine.timer, null);
    assert.equal(attempts, 3);
});
