/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(" windowChoice.addEventListener('change',");
const end = source.indexOf(" zoom.addEventListener('input',", start);
assert.ok(start >= 0 && end > start);

function controls(hasPreview = true) {
 const calls = [];
 function field(value) {
  let change;
  return {value, addEventListener(type, cb) { assert.equal(type, 'change'); change = cb; },
   changeTo(next) { this.value = next; change(); }};
 }
 const windowChoice = field('0'), center = field('7'), width = field('12');
 vm.runInNewContext(source.slice(start, end), {
  windowChoice, center, width,
  image: hasPreview ? {
   automatic: {center: 20, width: 30},
   windows: [{center: 40, width: 50}, {center: 60, width: 70}],
  } : null,
  cine: {stop() { calls.push('stop'); }},
  draw() { calls.push(['draw', center.value, width.value]); },
 });
 return {windowChoice, center, width, calls};
}

test('selecting manual mode does not overwrite or redraw existing field values', () => {
 const v = controls();
 v.windowChoice.changeTo('manual');
 assert.deepEqual([v.center.value, v.width.value], ['7', '12']);
 assert.deepEqual(v.calls, ['stop']);
});

test('automatic and indexed choices use their own values and stop playback before redraw', () => {
 const v = controls();
 v.windowChoice.changeTo('auto');
 v.windowChoice.changeTo('1');
 assert.deepEqual(v.calls, ['stop', ['draw', 20, 30], 'stop', ['draw', 60, 70]]);
});

for (const name of ['center', 'width']) {
 test('editing ' + name + ' marks the choice manual and preserves the other field', () => {
  const v = controls();
  v[name].changeTo('31');
  assert.equal(v.windowChoice.value, 'manual');
  assert.deepEqual(v.calls, ['stop', ['draw', ...(name === 'center' ? ['31','12'] : ['7','31'])]]);
 });
}

test('a stale preset index and a missing preview cannot replace the field values', () => {
 for (const [hasPreview, choice] of [[true, '9'], [false, 'auto']]) {
  const v = controls(hasPreview);
  v.windowChoice.changeTo(choice);
  assert.deepEqual([v.center.value, v.width.value], ['7', '12']);
  assert.deepEqual(v.calls, ['stop']);
 }
});
