/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/multiview.js'), 'utf8');
const start = source.indexOf('  async function drain(){');
const end = source.indexOf('\n  function selectSeries(', start);
assert.ok(start >= 0 && end > start);

test('a stale failed read cannot clear its replacement or stop the other comparison panel', async () => {
  const first = {number: 0, token: 1, element: {hidden: false},
    displayed: {id: 'fictional-replacement'}, status: {textContent: 'Nowy podgląd'}};
  const second = {number: 1, token: 1, element: {hidden: false},
    displayed: {id: 'fictional-second'}, status: {textContent: 'Oczekuje'}};
  const cleared = [];
  let rejectFirst, startFirst, controlsCalls = 0;
  const reading = new Promise(resolve => { startFirst = resolve; });
  const pending = new Map([
    [0, {p: first, token: 1, file: {arrayBuffer: () => new Promise((_, reject) => {
      rejectFirst = reject;
      startFirst();
    })}}],
    [1, {p: second, token: 1, file: {arrayBuffer: async () => { throw Error('fikcyjny błąd'); }}}]
  ]);
  const run = vm.runInNewContext('let draining=false;\n' + source.slice(start, end) +
    '\n({drain, isDraining: () => draining})', {
    pending,
    clearImage(p) { cleared.push(p.number); p.displayed = null; },
    controls() { controlsCalls++; },
    overlays() {}
  });
  const current = run.drain();
  await reading;
  first.token++;
  rejectFirst(Error('stary fikcyjny odczyt'));
  await current;

  assert.deepEqual(cleared, [1]);
  assert.deepEqual(first.displayed, {id: 'fictional-replacement'});
  assert.equal(first.status.textContent, 'Nowy podgląd');
  assert.equal(second.displayed, null);
  assert.equal(second.status.textContent, 'Nieobsługiwany lub błędny obraz');
  assert.equal(controlsCalls, 2);
  assert.equal(pending.size, 0);
  assert.equal(run.isDraining(), false);
});

test('a late successful read is discarded while the current frames in both panels still render', async () => {
  const drawn = [], decoded = [], cleared = [];
  function panel(number) {
    return {number, token: 1, element: {hidden: false}, status: {}, layer: {hidden: true},
      overlay: {setAttribute() {}}, displayed: null, settings: {},
      canvas: {getContext() { return {
        createImageData: () => ({data: new Uint8ClampedArray(4)}),
        putImageData: pixels => drawn.push([number, pixels.data[0]])
      }; }}};
  }
  const first = panel(0), second = panel(1);
  let resolveOld, signalRead;
  const started = new Promise(resolve => { signalRead = resolve; });
  const pending = new Map([
    [0, {p: first, token: 1, file: {arrayBuffer: () => {
      signalRead(); return new Promise(resolve => { resolveOld = resolve; });
    }}, entry: {study: 'old'}}],
    [1, {p: second, token: 1, file: {arrayBuffer: async () => Uint8Array.of(23).buffer},
      entry: {study: 'second'}}]
  ]);
  const run = vm.runInNewContext('let draining=false;\n' + source.slice(start, end) +
    '\n({drain, isDraining: () => draining})', {
    pending,
    dicomParser: {parseDicom(bytes) { decoded.push(bytes[0]); return bytes[0]; }},
    PhysioDicomPreview: {decode: value => ({rows: 1, cols: 1, values: [value]}), gray: value => value},
    PhysioDicomSeries: {geometry: () => null},
    PhysioDicomViewportSettings: {renderWindow: () => ({center: 0, width: 1, inverted: false})},
    PhysioDicomReference: {planeName: () => 'syntetyczny'},
    clearImage(p) { cleared.push(p.number); p.displayed = null; },
    fit() {}, controls() {}, overlays() {}
  });

  const rendering = run.drain();
  await started;
  first.token++;
  pending.set(0, {p: first, token: first.token,
    file: {arrayBuffer: async () => Uint8Array.of(42).buffer}, entry: {study: 'replacement'}});
  resolveOld(Uint8Array.of(99).buffer);
  await rendering;

  assert.deepEqual(decoded, [23, 42], 'the stale bytes must never reach the decoder');
  assert.deepEqual(drawn, [[1, 23], [0, 42]]);
  assert.deepEqual(cleared, []);
  assert.equal(first.displayed.study, 'replacement');
  assert.equal(second.displayed.study, 'second');
  assert.equal(first.layer.hidden, false);
  assert.equal(second.layer.hidden, false);
  assert.equal(pending.size, 0);
  assert.equal(run.isDraining(), false);
});
