/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const js = path.join(__dirname, '../apps/nextcloud_dicomplus/js');
const { Cine } = require(path.join(js, 'cine-core.js'));
const source = fs.readFileSync(path.join(js, 'viewer.js'), 'utf8');

for (const command of ['fit', 'reset']) {
  test('single-view ' + command + ' stops playback before changing the preview', async () => {
    const events = [];
    const registered = new Map();
    let queued;
    const cine = new Cine({
      schedule(fn) { queued = fn; return 0; },
      cancel(id) { assert.equal(id, 0); events.push('cancel'); },
      step() { events.push('unexpected step'); return true; },
      onState(active) { events.push(active ? 'started' : 'stopped'); },
    });
    const hooks = {
      cine,
      get(id) {
        return { addEventListener(event, callback) { assert.equal(event, 'click'); registered.set(id, callback); } };
      },
      fit() { events.push('fit'); },
      reset() { events.push('reset'); },
    };
    const registration = source.match(new RegExp("get\\('" + command + "'\\)\\.addEventListener\\('click',\\(\\)=>\\{[^}]*\\}\\);"));
    assert.ok(registration, 'expected exact viewer control registration');
    vm.runInNewContext(registration[0], hooks);
    assert.equal(cine.start(5), true);
    const staleCallback = queued;
    registered.get(command)();
    await staleCallback();
    assert.equal(cine.active, false);
    assert.equal(cine.timer, null);
    assert.deepEqual(events, ['started', 'cancel', 'stopped', command]);
  });
}
