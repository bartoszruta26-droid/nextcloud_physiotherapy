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

    // Restart both panels from the previous offsets instead of a reset origin.
    right.emit(termination, 8, 59, 52);
    assert.equal(right.p.drag, null);
    left.emit('pointerdown', 17, 300, 300);
    right.emit('pointerdown', 18, 400, 400);
    assert.deepEqual([left.captures, right.captures], [[7, 17], [8, 18]]);

    // Events queued from the retired captures must not affect either restart.
    left.emit('pointermove', 7, 360, 370);
    right.emit('pointermove', 8, 460, 470);
    left.emit(termination, 7, 360, 370);
    right.emit(termination, 8, 460, 470);
    assert.deepEqual(fits, [[0, 4, 8], [1, 25, 23], [1, 29, 27]]);
    assert.equal(left.p.drag.id, 17);
    assert.equal(right.p.drag.id, 18);

    left.emit('pointermove', 17, 298, 303);
    right.emit('pointermove', 18, 405, 396);
    assert.deepEqual(fits.slice(3), [[0, 2, 11], [1, 34, 23]]);
  });
}
