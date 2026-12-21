/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Cine} = require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('stopping and restarting one CINE controller leaves another controller at its own rate', async () => {
  const timers = new Map(), cancelled = [], states = [[], []], steps = [0, 0];
  let handle = 0;
  const make = owner => new Cine({
    schedule(run, delay) {
      const id = ++handle;
      timers.set(id, {run, delay, owner});
      return id;
    },
    cancel(id) { cancelled.push(id); timers.delete(id); },
    step() { steps[owner]++; return true; },
    onState(active) { states[owner].push(active); },
  });
  async function fire(id) {
    const current = timers.get(id);
    assert.ok(current, 'test clock has a pending callback');
    timers.delete(id);
    await current.run();
  }
  const left = make(0), right = make(1);
  assert.equal(left.start(5), true);
  assert.equal(right.start(10), true);
  const oldLeft = timers.get(1).run;
  assert.deepEqual([...timers.values()].map(({owner, delay}) => [owner, delay]), [[0, 200], [1, 100]]);

  left.stop();
  assert.deepEqual(cancelled, [1]);
  assert.deepEqual([...timers.keys()], [2]);
  assert.equal(left.start(4), true);
  await oldLeft(); // A browser callback already dispatched before cancellation.
  assert.deepEqual(steps, [0, 0]);
  assert.deepEqual([...timers.keys()], [2, 3]);

  await fire(2);
  assert.deepEqual(steps, [0, 1]);
  assert.equal(timers.get(4).delay, 100);
  await fire(3);
  assert.deepEqual(steps, [1, 1]);
  assert.equal(timers.get(5).delay, 250);
  left.stop();
  assert.deepEqual([...timers.keys()], [4]);
  assert.equal(right.active, true);
  right.stop();
  assert.deepEqual(cancelled, [1, 5, 4]);
  assert.deepEqual(states, [[true, false, true, false], [true, false]]);
  assert.equal(timers.size, 0);
});
