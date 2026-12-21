/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const PhysioPlanText = require('../js/plan-text.js');

test('cancelled middle TXT export does not alter either confirmed download', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
  const begin = source.indexOf(' function downloadText(plan)');
  const end = source.indexOf(' function download(plan)', begin);
  assert.ok(begin >= 0 && end > begin);

  const choices = [true, false, true];
  const blobs = [], clicks = [], cleanup = [], scheduled = [];
  const status = { textContent: '' };
  const download = vm.runInNewContext(source.slice(begin, end) + '\ndownloadText', {
    confirm() { assert.ok(choices.length); return choices.shift(); },
    PhysioPlanText, Blob, status,
    URL: {
      createObjectURL(blob) { const url = 'blob:plan-' + blobs.length; blobs.push({ blob, url }); return url; },
      revokeObjectURL(url) { cleanup.push(url); }
    },
    document: {
      createElement(tag) {
        assert.equal(tag, 'a');
        return { click() { clicks.push([this.href, this.download]); } };
      }
    },
    setTimeout(callback) { scheduled.push(callback); }
  });

  download({ title: 'Pierwsza próba', items: [{ title: 'Pozycja A' }] });
  download({ title: 'Anulowana próba', items: [{ title: 'Pozycja B' }] });
  assert.equal(blobs.length, 1);
  assert.equal(clicks.length, 1);
  assert.equal(scheduled.length, 1);
  assert.equal(status.textContent, 'Przygotowano lokalny plik tekstowy');

  download({ title: 'Ostatnia próba', items: [{ title: 'Pozycja C' }] });
  assert.deepEqual(choices, []);
  assert.deepEqual(clicks, [['blob:plan-0', 'konspekt.txt'], ['blob:plan-1', 'konspekt.txt']]);
  assert.deepEqual(await Promise.all(blobs.map(x => x.blob.text())),
    ['Pierwsza próba\n\n1. Pozycja A\n', 'Ostatnia próba\n\n1. Pozycja C\n']);
  assert.equal(scheduled.length, 2);
  assert.deepEqual(cleanup, []);
  scheduled[1]();
  scheduled[0]();
  assert.deepEqual(cleanup, ['blob:plan-1', 'blob:plan-0']);
});
