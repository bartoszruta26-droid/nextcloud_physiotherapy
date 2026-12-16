/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
function between(start, end) {
 const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
 assert.ok(a >= 0 && b > a);
 return source.slice(a, b);
}
const open = between(' async function open()', ' function go(');
const select = between(' function selectGroup()', ' async function indexFiles()');
const frame = marker => {
 const bytes = new Uint8Array(133);
 bytes.set([68, 73, 67, 77, marker], 128);
 return bytes.buffer;
};
const settle = () => new Promise(resolve => setImmediate(resolve));

for (const outcome of ['resolves', 'rejects']) {
 test('late frame from the previous series cannot replace the current preview: ' + outcome, async () => {
  let finishOld, failOld;
  const old = new Promise((resolve, reject) => { finishOld = resolve; failOld = reject; });
  const allFiles = [
   {size: 133, arrayBuffer: () => old},
   {size: 133, arrayBuffer: async () => frame(2)}
  ];
  const selector = {value: '0'}, canvas = {}, meta = {}, note = {};
  const parsed = [], messages = [];
  const ctx = {
   selector, allFiles, canvas, meta, get: () => note,
   cine: {stop() {}}, cineControls() {}, navigation() {}, windowOptions() {},
   dicomParser: {parseDicom(bytes) {parsed.push(bytes[132]); return bytes[132];}},
   PhysioDicomPreview: {decode: marker => ({marker, cols: marker, rows: 1, modality: 'synthetic'})},
   setStatus: text => messages.push(text)
  };
  const series = vm.runInNewContext(`
   let request = 0, lastWheel, files = [], index = 0, image = null;
   const groups = [{items: [0]}, {items: [1]}];
   function clearImage() { image = null; meta.textContent = ''; }
   function reset() { return true; }
   ${open}
   ${select}
   ({selectGroup, current: () => image?.marker})
  `, ctx);
  series.selectGroup();
  selector.value = '1';
  series.selectGroup();
  await settle();
  assert.equal(series.current(), 2);
  assert.equal(canvas.width, 2);
  const goodMeta = meta.textContent, goodStatus = messages.at(-1), statusCount = messages.length;
  assert.match(goodStatus, /podgląd techniczny/);

  if (outcome === 'resolves') finishOld(frame(1));
  else failOld(Error('synthetic read error'));
  await settle();
  assert.deepEqual(parsed, [2]);
  assert.equal(series.current(), 2);
  assert.equal(canvas.width, 2);
  assert.equal(meta.textContent, goodMeta);
  assert.equal(messages.at(-1), goodStatus);
  assert.equal(messages.length, statusCount);
 });
}
