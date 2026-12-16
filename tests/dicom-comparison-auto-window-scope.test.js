/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

test('automatic presentation clears the override only on the selected rendered panel', () => {
 const src = fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
 const start = src.indexOf("  get('window-auto').addEventListener");
 const end = src.indexOf('\n', start);
 assert.ok(start >= 0 && end > start);
 const views = [
  {displayed: {}, settings: {window: {fixture: 'left'}, invert: true}},
  {displayed: {}, settings: {window: {fixture: 'right'}, invert: false}},
  {displayed: null, settings: {window: {fixture: 'not ready'}, invert: true}},
 ];
 const queued = [];
 let handler;
 const context = {panels: views, active: 2,
  get(id) {
   assert.equal(id, 'window-auto');
   return {addEventListener(type, fn) { assert.equal(type, 'click'); handler = fn; }};
  },
  enqueue(view) { queued.push(views.indexOf(view)); },
 };
 vm.runInNewContext(src.slice(start, end), context);
 handler();
 assert.deepEqual(queued, []);
 assert.deepEqual(views[2].settings.window, {fixture: 'not ready'});
 context.active = 1;
 handler();
 assert.deepEqual(queued, [1]);
 assert.equal(views[1].settings.window, null);
 assert.deepEqual(views[0].settings.window, {fixture: 'left'});
 assert.deepEqual(views.map(view => view.settings.invert), [true, false, true]);
 context.active = 0;
 handler();
 assert.deepEqual(queued, [1, 0]);
 assert.equal(views[0].settings.window, null);
});
