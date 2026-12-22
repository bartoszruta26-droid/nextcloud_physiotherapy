/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { Cine } = require('../apps/nextcloud_dicomplus/js/cine-core.js');
const viewer = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');

test('paired hide events cancel once and only a manual restart plays a new frame', async () => {
  const handlers = new Map(), callbacks = [], states = [], cancellations = [];
  let steps = 0;
  const cine = new Cine({
    schedule(callback) { callbacks.push(callback); return callbacks.length - 1; },
    cancel(id) { cancellations.push(id); },
    step() { steps++; return false; },
    onState(active) { states.push(active); }
  });
  const register = (name, fn) => handlers.set(name, fn);
  const document = { hidden: false, addEventListener: register };
  const window = { addEventListener: register };
  for (const pattern of [" document.addEventListener('visibilitychange'", " window.addEventListener('pagehide'"]) {
    const handler = viewer.split('\n').find(line => line.startsWith(pattern));
    assert.ok(handler, pattern);
    vm.runInNewContext(handler, { document, window, cine });
  }
  assert.equal(cine.start(4), true);
  document.hidden = true;
  handlers.get('visibilitychange')();
  handlers.get('pagehide')({ persisted: true });
  assert.deepEqual(cancellations, [0]);
  assert.deepEqual(states, [true, false]);

  document.hidden = false;
  handlers.get('visibilitychange')();
  assert.equal(cine.active, false);
  assert.equal(callbacks.length, 1);
  assert.equal(cine.start(5), true);
  await callbacks[0]();
  assert.equal(steps, 0);
  assert.equal(cine.timer, 1);
  await callbacks[1]();
  assert.equal(steps, 1);
  assert.equal(cine.active, false);
  assert.deepEqual(cancellations, [0]);
  assert.deepEqual(states, [true, false, true, false]);
});
