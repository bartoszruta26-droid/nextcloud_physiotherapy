/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(" zoom.addEventListener('input',");
const end = source.indexOf('\n', start);
assert.ok(start >= 0 && end > start);

function setup(image) {
 const calls = [];
 let input;
 let playing = true;
 const context = {
  image,
  zoom: {
   value: '1.75',
   addEventListener(name, handler) {
    assert.equal(name, 'input');
    input = handler;
   }
  },
  cine: {stop() { playing = false; calls.push(['stop']); }},
  setScale(value) { calls.push(['scale', value, playing]); }
 };
 vm.runInNewContext(source.slice(start, end), context);
 return {input, calls, context};
}

test('a manual zoom input stops CINE before applying the current zoom value', () => {
 const {input, calls, context} = setup({});
 input();
 context.zoom.value = '0.8';
 input();
 assert.deepEqual(calls, [['stop'], ['scale', 1.75, false], ['stop'], ['scale', 0.8, false]]);
});

test('zoom without a preview stops CINE but does not try to redraw or scale', () => {
 const {input, calls} = setup(null);
 input();
 assert.deepEqual(calls, [['stop']]);
});
