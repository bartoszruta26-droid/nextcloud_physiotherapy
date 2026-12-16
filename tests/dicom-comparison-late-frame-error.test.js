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
