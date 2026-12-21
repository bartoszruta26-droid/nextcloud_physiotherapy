/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const js = path.join(__dirname, '../apps/nextcloud_dicomplus/js');
const {Cine} = require(path.join(js, 'cine-core.js'));
const PhysioDicomStack = require(path.join(js, 'stack-navigation.js'));

const source = fs.readFileSync(path.join(js, 'viewer.js'), 'utf8');
const go = source.match(/^ function go\(command\)\{.*\}$/m)?.[0];
const sliderRegistration = source.match(/slider\.addEventListener\('change',\(\)=>go\(Number\(slider\.value\)-1\)\);/)?.[0];
assert.ok(go && sliderRegistration, 'read the viewer handler and manual navigation function');

for (const [value, expectedRenders] of [['1', []], ['3', ['open:2']]]) {
  test('using the single-view slider cancels the queued CINE frame: ' + value, async () => {
    const events = [];
    let queued, change, stepCalls = 0;
    const cine = new Cine({
      schedule(callback) { queued = callback; return 7; },
      cancel(handle) { assert.equal(handle, 7); events.push('cancel'); },
      step() { stepCalls++; return true; },
      onState(active) { events.push(active ? 'start' : 'stop'); },
    });
    const slider = {value, addEventListener(type, fn) { assert.equal(type, 'change'); change = fn; }};
    const harness = vm.runInNewContext('let index=0,files=[{},{},{}];\n' + go + '\n' +
      'function open(){record(index);}\n' + sliderRegistration + '\n({index: () => index})', {
      cine, slider, PhysioDicomStack, record: index => events.push('open:' + index),
    });

    assert.equal(cine.start(5), true);
    const alreadyDispatched = queued;
    change();
    await alreadyDispatched();

    assert.equal(cine.active, false);
    assert.equal(cine.timer, null);
    assert.equal(stepCalls, 0, 'old tick cannot take back control from the slider');
    assert.equal(harness.index(), Number(value) - 1);
    assert.deepEqual(events, ['start', 'cancel', 'stop', ...expectedRenders]);
  });
}
