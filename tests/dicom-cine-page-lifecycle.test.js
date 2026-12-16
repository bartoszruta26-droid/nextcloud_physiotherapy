/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { Cine } = require('../apps/nextcloud_dicomplus/js/cine-core.js');

const viewer = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');

for (const event of ['visibilitychange', 'pagehide']) {
  test('CINE stops on ' + event + ' and does not resume when visible again', async () => {
    const handlers = new Map();
    const callbacks = [];
    const states = [];
    const cancellations = [];
    let steps = 0;
    const cine = new Cine({
      schedule(callback) { return callbacks.push(callback) - 1; },
      cancel(id) { cancellations.push(id); },
      step() { steps++; return true; },
      onState(active) { states.push(active); }
    });
    const add = (name, callback) => handlers.set(name, callback);
    const document = { hidden: false, addEventListener: add };
    const window = { addEventListener: add };
    for (const prefix of [" document.addEventListener('visibilitychange'", " window.addEventListener('pagehide'"]) {
      const line = viewer.split('\n').find(line => line.startsWith(prefix));
      assert.ok(line, prefix);
      vm.runInNewContext(line, { document, window, cine });
    }
    assert.equal(cine.start(5), true);
    handlers.get('visibilitychange')();
    assert.equal(cine.active, true, 'visible notification must not stop playback');
    document.hidden = event === 'visibilitychange';
    handlers.get(event)();
    assert.equal(cine.active, false);
    assert.deepEqual(cancellations, [0]);
    await callbacks[0]();
    document.hidden = false;
    handlers.get('visibilitychange')();
    assert.equal(steps, 0);
    assert.equal(callbacks.length, 1);
    assert.deepEqual(states, [true, false]);
  });
}
