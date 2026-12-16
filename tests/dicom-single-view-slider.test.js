/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const js = path.join(__dirname, '../apps/nextcloud_dicomplus/js');
const PhysioDicomStack = require(path.join(js, 'stack-navigation.js'));
const viewer = fs.readFileSync(path.join(js, 'viewer.js'), 'utf8');
const start = viewer.indexOf(' function go(command)');
const end = viewer.indexOf('\n', start + 1);
const handler = viewer.match(/slider\.addEventListener\('change',\(\)=>go\(Number\(slider\.value\)[^;]*;/);
assert.ok(start >= 0 && end > start && handler, 'expected single-view source handlers');

function fixture(count, current) {
  const renders = [];
  let change;
  const slider = {value:'', addEventListener(name, fn){assert.equal(name,'change'); change=fn;}};
  const context = {
    slider, PhysioDicomStack, files:Array.from({length:count}, (_,i)=>'fixture-'+i),
    index:current, cine:{stop(){}}, open(){renders.push(context.index);},
  };
  vm.runInNewContext(viewer.slice(start,end) + '\n' + handler[0], context);
  return {renders, move(value){slider.value=value; change(); return context.index;}};
}

test('the one-based slider can select both ends without repeating the current frame', () => {
  const h = fixture(4, 1);
  assert.equal(h.move('1'), 0);
  assert.equal(h.move('4'), 3);
  assert.equal(h.move('4'), 3);
  assert.equal(h.move('2'), 1);
  assert.deepEqual(h.renders, [0,3,1]);
});

test('empty and out-of-range slider values do not open a frame', () => {
  const h = fixture(3, 1);
  for (const value of ['0','4','2.5','']) assert.equal(h.move(value),1);
  assert.deepEqual(h.renders, []);
  const empty = fixture(0,0);
  assert.equal(empty.move('1'),0);
  assert.deepEqual(empty.renders, []);
});
