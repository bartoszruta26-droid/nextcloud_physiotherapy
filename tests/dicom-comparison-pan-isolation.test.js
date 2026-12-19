/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf("   surface.addEventListener('pointerdown'");
const end = source.indexOf("   surface.addEventListener('auxclick'", start);
assert.ok(start >= 0 && end > start);

for (const termination of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  test(termination + ' ends only the owning comparison-panel pan', () => {
    const activePanels = [], fits = [];
    function panel(number, x, y) {
      const controls = new Map(), captures = [];
      const surface = {
        addEventListener(name, listener) { controls.set(name, listener); },
        focus() {},
        setPointerCapture(id) { captures.push(id); },
      };
      const p = {number, displayed: {synthetic: true}, settings: {x, y}, drag: null};
      vm.runInNewContext(source.slice(start, end), {
        p, i: number, surface, active: 0, referenceDrag: null,
        activate: i => activePanels.push(i),
        fit: item => fits.push([item.number, item.settings.x, item.settings.y]),
        moveReferenceDrag: () => false,
      });
      return {
        p, captures,
        emit(type, pointerId, clientX, clientY) {
          const event = {button: 1, pointerId, clientX, clientY,
            preventDefault() { this.defaultPrevented = true; }};
          controls.get(type)(event);
          return event;
        },
      };
    }

    const left = panel(0, 0, 0), right = panel(1, 20, 25);
    assert.equal(left.emit('pointerdown', 7, 100, 100).defaultPrevented, true);
    assert.equal(right.emit('pointerdown', 8, 50, 50).defaultPrevented, true);
    assert.deepEqual([left.captures, right.captures], [[7], [8]]);
    assert.deepEqual(activePanels, [0, 1]);
    left.emit(termination, 8, 100, 100); // Foreign pointer does not end left pan.
    left.emit('pointermove', 7, 104, 108);
    right.emit('pointermove', 8, 55, 48);
    assert.deepEqual(fits, [[0, 4, 8], [1, 25, 23]]);

    left.emit(termination, 7, 104, 108);
    left.emit('pointermove', 7, 106, 110);
    right.emit('pointermove', 8, 59, 52);
    assert.deepEqual(fits, [[0, 4, 8], [1, 25, 23], [1, 29, 27]]);
    assert.equal(left.p.drag, null);
    assert.equal(right.p.drag.id, 8);
  });
}

function createPanHarness(capture) {
  const handlers = new Map();
  const surface = {
    addEventListener(name, handler) { handlers.set(name, handler); },
    focus() {},
    setPointerCapture: capture,
  };
  const p = {displayed: {synthetic: true}, settings: {x: 10, y: 20}, drag: null};
  vm.runInNewContext(source.slice(start, end), {
    p, i: 0, surface, referenceDrag: null,
    activate() {}, fit() {}, moveReferenceDrag: () => false,
  });
  return {p, emit(name, pointerId, clientX = 0, clientY = 0) {
    const event = {button: 1, pointerId, clientX, clientY,
      preventDefault() { this.defaultPrevented = true; }};
    handlers.get(name)(event);
    return event;
  }};
}

test('a later middle-button pointer does not replace the panel pan owner', () => {
  const captures = [];
  const {p, emit} = createPanHarness(id => captures.push(id));
  emit('pointerdown', 7);
  emit('pointerdown', 8);
  emit('pointermove', 8, 100, 100);
  emit('pointercancel', 8);
  emit('pointermove', 7, 3, 5);
  assert.deepEqual(captures, [7]);
  assert.deepEqual(p.settings, {x: 13, y: 25});
  assert.equal(p.drag.id, 7);
});

test('a pointer that ended before capture leaves no pan to block the next pointer', () => {
  const {p, emit} = createPanHarness(id => {
    if (id === 7) throw Object.assign(new Error('pointer inactive'), {name: 'NotFoundError'});
  });
  assert.doesNotThrow(() => emit('pointerdown', 7));
  assert.equal(p.drag, null);
  emit('pointermove', 7, 30, 50);
  assert.deepEqual(p.settings, {x: 10, y: 20});
  assert.equal(emit('pointerdown', 8).defaultPrevented, true);
  emit('pointermove', 8, 3, 5);
  assert.deepEqual(p.settings, {x: 13, y: 25});
});
