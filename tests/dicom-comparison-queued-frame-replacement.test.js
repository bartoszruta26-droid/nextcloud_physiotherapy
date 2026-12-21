/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf('  function invalidate(p){');
const end = source.indexOf('\n  function selectSeries(', start);
assert.ok(start >= 0 && end > start);

function panel(number, items) {
  const renders = [];
  return {
    number, index: 0, token: 0, group: {items}, element: {hidden: false},
    slider: {}, counter: {}, status: {}, layer: {hidden: true}, overlay: {setAttribute() {}},
    settings: {}, renders,
    canvas: {getContext() {return {
      createImageData: () => ({data: new Uint8ClampedArray(4)}),
      putImageData: pixels => renders.push(pixels.data[0]),
    };}},
  };
}

for (const outcome of ['success', 'failure']) {
  test('latest request for one panel does not displace its peer after a stale ' + outcome, async () => {
    const left = panel(0, [0, 1, 2]);
    const right = panel(1, [3]);
    const reads = [], decoded = [];
    let release, reject;
    const delayed = new Promise((ok, no) => { release = ok; reject = no; });
    const files = [0, 1, 2, 3].map(id => ({
      arrayBuffer() {
        reads.push(id);
        return id === 0 ? delayed : Promise.resolve(Uint8Array.of(id).buffer);
      },
    }));
    const context = {
      files, entries: new Map(files.map((_, id) => [id, {study: String(id)}])),
      clearImage(p) { p.displayed = null; p.layer.hidden = true; },
      controls() {}, overlays() {}, fit() {},
      dicomParser: {parseDicom(bytes) { decoded.push(bytes[0]); return bytes[0]; }},
      PhysioDicomPreview: {
        decode(id) { return {cols: 1, rows: 1, values: [id]}; }, gray: value => value,
      },
      PhysioDicomSeries: {geometry: () => null},
      PhysioDicomReference: {planeName: () => 'Próba syntetyczna'},
      PhysioDicomViewportSettings: {renderWindow: () => ({center: 0, width: 1})},
    };
    const view = vm.runInNewContext('const pending = new Map(); let draining = false;\n' +
      source.slice(start, end) + '\n({enqueue, pending, isDraining: () => draining})', context);
    view.enqueue(left);
    view.enqueue(right);
    left.index = 1;
    view.enqueue(left);
    left.index = 2;
    view.enqueue(left);
    assert.deepEqual(reads, [0]);
    assert.deepEqual([...view.pending.keys()], [1, 0]);
    assert.equal(left.slider.value, '3');
    assert.equal(right.slider.value, '1');

    if (outcome === 'success') release(Uint8Array.of(0).buffer);
    else reject(Error('Spóźniona próba syntetyczna'));
    await new Promise(setImmediate);

    assert.deepEqual(reads, [0, 3, 2]);
    assert.deepEqual(decoded, [3, 2]);
    assert.deepEqual(left.renders, [2]);
    assert.deepEqual(right.renders, [3]);
    assert.equal(left.displayed.study, '2');
    assert.equal(right.displayed.study, '3');
    assert.equal(left.layer.hidden, false);
    assert.equal(right.layer.hidden, false);
    assert.equal(view.pending.size, 0);
    assert.equal(view.isDraining(), false);
  });
}
