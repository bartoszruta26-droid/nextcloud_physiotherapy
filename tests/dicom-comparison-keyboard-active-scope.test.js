/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname,
  '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf("   surface.addEventListener('keydown',");
const end = source.indexOf("\n   select.addEventListener(", start);
assert.ok(start >= 0 && end > start);

function fixture() {
  const calls = [];
  const panels = Array.from({length: 2}, (_, number) => ({
    number, displayed: true, group: {items: [{}, {}]}, settings: {zoom: 1}
  }));
  const dispatchers = panels.map((p, i) => {
    let onKey;
    vm.runInNewContext(source.slice(start, end), {
      surface: {addEventListener(_event, handler) { onKey = handler; }},
      p, i, active: 1,
      navigate: (panel, command) => calls.push(['navigate', panel.number, command]),
      fit: panel => calls.push(['fit', panel.number]),
      controls: () => calls.push(['controls']),
      PhysioDicomViewportSettings: {zoomFactor: factor => factor}
    });
    return (key, options = {}) => {
      let consumed = false;
      onKey({key, ...options, preventDefault() { consumed = true; }});
      return consumed;
    };
  });
  return {calls, panels, keys: dispatchers};
}

test('only the active comparison panel handles plain frame navigation', () => {
  const f = fixture();
  assert.equal(f.keys[0]('ArrowRight'), false);
  for (const option of ['shiftKey', 'ctrlKey', 'metaKey', 'altKey', 'isComposing', 'defaultPrevented']) {
    assert.equal(f.keys[1]('ArrowRight', {[option]: true}), false, option);
  }
  assert.deepEqual(f.calls, []);
  assert.equal(f.keys[1]('ArrowRight'), true);
  assert.equal(f.keys[1]('Home'), true);
  assert.deepEqual(f.calls, [['navigate', 1, 'next'], ['navigate', 1, 'first']]);
});

test('shifted plus can zoom the active displayed panel, but browser shortcuts and empty panels are ignored', () => {
  const f = fixture();
  assert.equal(f.keys[0]('+', {shiftKey: true}), false);
  assert.equal(f.keys[1]('+', {ctrlKey: true}), false);
  assert.equal(f.keys[1]('+', {shiftKey: true}), true);
  assert.deepEqual(f.panels.map(p => p.settings.zoom), [1, 1.25]);
  f.panels[1].displayed = false;
  assert.equal(f.keys[1]('-'), false);
  assert.deepEqual(f.calls, [['fit', 1], ['controls']]);
});

test('an active comparison panel with no frames leaves navigation keys unhandled', () => {
  const f = fixture();
  for (const group of [null, {items: []}]) {
    f.panels[1].group = group;
    f.panels[1].displayed = false;
    for (const key of ['ArrowRight', 'PageDown', 'Home', 'End']) {
      assert.equal(f.keys[1](key), false, key);
    }
  }
  assert.deepEqual(f.calls, []);
  f.panels[1].group = {items: [{}, {}]};
  assert.equal(f.keys[1]('End'), true);
  assert.deepEqual(f.calls, [['navigate', 1, 'last']]);
});
