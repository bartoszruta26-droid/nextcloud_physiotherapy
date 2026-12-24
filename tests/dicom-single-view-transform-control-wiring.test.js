/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const handlers = source.split('\n').filter(line => /get\('(rotate|flip-x|flip-y)'\)\.addEventListener\('click'/.test(line));
assert.equal(handlers.length, 3);

function viewer(hasPreview = true) {
  const events = [];
  const controls = new Map();
  const context = vm.createContext({
    image: hasPreview ? {} : null, rotation: 0, flipX: false, flipY: false,
    cine: { stop() { events.push('stop'); } },
    layout() { events.push([context.rotation, context.flipX, context.flipY]); },
    get(id) {
      return { addEventListener(type, cb) {
        assert.equal(type, 'click');
        controls.set(id, cb);
      } };
    },
  });
  vm.runInContext(handlers.join('\n'), context);
  return { events, click: (...ids) => ids.forEach(id => controls.get(id)()) };
}

test('rotating the preview stops CINE first and returns to zero after four clicks', () => {
  const h = viewer();
  h.click('rotate', 'rotate', 'rotate', 'rotate');
  assert.deepEqual(h.events, [
    'stop', [90, false, false], 'stop', [180, false, false],
    'stop', [270, false, false], 'stop', [0, false, false],
  ]);
});

test('each mirror button changes only its own state and keeps the selected rotation', () => {
  const h = viewer();
  h.click('rotate', 'flip-x', 'flip-y', 'flip-x', 'flip-y');
  assert.deepEqual(h.events, [
    'stop', [90, false, false], 'stop', [90, true, false],
    'stop', [90, true, true], 'stop', [90, false, true], 'stop', [90, false, false],
  ]);
});

test('rotate and mirror stop playback but do not initiate layout without a preview', () => {
  const h = viewer(false);
  h.click('rotate', 'flip-x', 'flip-y');
  assert.deepEqual(h.events, ['stop', 'stop', 'stop']);
});
