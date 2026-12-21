/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
function section(first, last) {
  const start = src.indexOf(first);
  const end = src.indexOf(last, start);
  assert.ok(start >= 0 && end > start);
  return src.slice(start, end);
}
function viewer() {
  const attrs = new Map(), writes = [], callbacks = {};
  const button = {
    setAttribute: (name, value) => attrs.set(name, value),
    addEventListener: (name, callback) => {callbacks[name] = callback;},
  };
  const ctx = {
    negative: button, viewport: {scrollLeft: 0, scrollTop: 0},
    cine: {stop() { writes.push('stop'); }},
    windowChoice: {}, zoom: {}, center: {value: ''}, width: {value: ''},
    stage: {style: {}}, meta: {},
    canvas: {style: {}, getContext() {return {
      createImageData: () => ({data: []}),
      putImageData() {writes.push('draw');},
    };}},
    PhysioDicomPreview: {gray(_value, _center, _width, negative) {
      writes.push(['render polarity', negative]);
      return 128;
    }},
    PhysioDicomTransform: {fit: () => 1},
    layout() {}, windowOptions() {},
    setStatus(message) { writes.push(message); },
  };
  const code = [
    'let image=null, invert=false, rotation=0, flipX=false, flipY=false, scale=1, drag=null;',
    section(' function updateNegativeControl(', ' const slider='),
    section(' function draw()', ' async function open()'),
    section(' updateNegativeControl(false);\n negative.addEventListener', " get('rotate')"),
    'globalThis.clear=clearImage;',
    'globalThis.replace=inverted=>{image={cols:1,rows:1,values:[0],center:2,width:4,windows:[],inverted};return reset();};',
  ].join('\n');
  vm.runInNewContext(code, ctx);
  return {button, pressed: () => attrs.get('aria-pressed'), click: () => callbacks.click(),
    replace: ctx.replace, clear: ctx.clear, writes};
}

test('the negative control remains inactive with no ready preview', () => {
  const v = viewer();
  assert.equal(v.button.disabled, true);
  assert.equal(v.pressed(), 'false');
  v.click();
  assert.deepEqual(v.writes, []);
});

for (const inverted of [false, true]) {
  test('the negative control reflects user choice, not file polarity: ' + inverted, () => {
    const v = viewer();
    assert.equal(v.replace(inverted), true);
    assert.equal(v.button.disabled, false);
    assert.equal(v.pressed(), 'false');
    assert.deepEqual(v.writes.splice(0), [['render polarity', inverted], 'draw']);
    v.click();
    assert.equal(v.pressed(), 'true');
    assert.deepEqual(v.writes.splice(0), ['stop', ['render polarity', !inverted], 'draw']);

    v.clear();
    assert.equal(v.button.disabled, true);
    assert.equal(v.pressed(), 'false');
    v.click();
    assert.deepEqual(v.writes, []);
    assert.equal(v.replace(inverted), true);
    assert.equal(v.button.disabled, false);
    assert.equal(v.pressed(), 'false');
    assert.deepEqual(v.writes, [['render polarity', inverted], 'draw']);
  });
}
