/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const PhysioDicomViewportSettings = require('../apps/nextcloud_dicomplus/js/viewport-settings.js');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf('  function fit(p){');
const end = source.indexOf('\n  function overlays()', start);
const resize = source.split('\n').filter(line => /window\.addEventListener\('resize'|new ResizeObserver/.test(line));
assert.ok(start >= 0 && end > start);
assert.equal(resize.length, 2);

function panel(width, height, zoom, x, y) {
  return {
    displayed: {}, element: {hidden: false}, canvas: {width: 100, height: 100},
    surface: {clientWidth: width, clientHeight: height}, settings: {zoom, x, y},
    layer: {style: {width: '80px', height: '80px', transform: 'translate(0px,0px)'}},
  };
}

function fixture(panels, useObserver) {
  const grid = {};
  let onWindow, onGrid;
  class Observer {
    constructor(callback) { onGrid = callback; }
    observe(target) { assert.equal(target, grid); }
  }
  vm.runInNewContext(source.slice(start, end) + '\n' + resize.join('\n'), {
    panels, grid, PhysioDicomViewportSettings,
    window: {addEventListener(type, fn) { assert.equal(type, 'resize'); onWindow = fn; }},
    ResizeObserver: useObserver ? Observer : undefined,
  });
  assert.equal(typeof onWindow, 'function');
  assert.equal(typeof onGrid, useObserver ? 'function' : 'undefined');
  return useObserver ? onGrid : onWindow;
}

for (const observeGrid of [false, true]) {
  const event = observeGrid ? 'grid observer' : 'window resize';
  test(event + ' fits two panels against their own dimensions and clamps only overflowing axes', () => {
    const left = panel(200, 150, 2, 170, -60);
    const right = panel(140, 280, 1, -60, 170);
    fixture([left, right], observeGrid)();
    assert.deepEqual(left.layer.style, {width: '300px', height: '300px', transform: 'translate(50px,-60px)'});
    assert.deepEqual(right.layer.style, {width: '140px', height: '140px', transform: 'translate(0px,0px)'});
    assert.deepEqual(left.settings, {zoom: 2, x: 50, y: -60});
    assert.deepEqual(right.settings, {zoom: 1, x: 0, y: 0});
  });

  test(event + ' preserves hidden, unmeasured and empty panels until each is ready', () => {
    const hidden = panel(140, 160, 2, 15, -20);
    const unmeasured = panel(0, 100, 2, -15, 20);
    const empty = panel(120, 100, 2, 10, 20);
    hidden.element.hidden = true;
    empty.displayed = null;
    const items = [hidden, unmeasured, empty];
    const snapshot = () => items.map(p => structuredClone([p.settings, p.layer.style]));
    const before = snapshot();
    const update = fixture(items, observeGrid);
    update();
    assert.deepEqual(snapshot(), before);

    hidden.element.hidden = false;
    unmeasured.surface.clientWidth = 100;
    update();
    assert.deepEqual(hidden.layer.style, {width: '280px', height: '280px', transform: 'translate(15px,-20px)'});
    assert.deepEqual(unmeasured.layer.style, {width: '200px', height: '200px', transform: 'translate(-15px,20px)'});
    assert.deepEqual(snapshot()[2], before[2]);
  });
}
