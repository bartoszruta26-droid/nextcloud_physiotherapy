/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../js/plans.js'), 'utf8');
const start = source.indexOf(' function moveSection(');
const end = source.indexOf('\n function renameSection(', start);
assert.ok(start >= 0 && end > start);

function fixture() {
  const draft = [
    { section: 'A', title: 'Pierwsza migawka A', exerciseId: 'wspólny', sourceIndex: 0 },
    { section: 'A', title: 'Druga migawka A', exerciseId: 'wspólny', sourceIndex: 1 },
    { section: 'B', title: 'Osobna migawka B', exerciseId: 'inne', sourceIndex: 2 },
    { section: 'A', title: 'Oddalona migawka A', exerciseId: 'wspólny', sourceIndex: 3 },
    { section: 'C', title: 'Koniec', exerciseId: 'koniec', sourceIndex: 4 },
  ];
  const original = [...draft], rendered = [];
  const move = vm.runInNewContext(source.slice(start, end) + '\nmoveSection', {
    draft, renderDraft: index => rendered.push(index),
  });
  return {draft, original, rendered, move};
}

test('moving an adjacent group down keeps its snapshot order and does not gather matching names', () => {
  const f = fixture();
  f.move(1, 1);
  assert.deepEqual(f.draft.map(row => row.sourceIndex), [2, 0, 1, 3, 4]);
  assert.deepEqual(f.rendered, [1]);
  assert.strictEqual(f.draft[1], f.original[0]);
  assert.strictEqual(f.draft[2], f.original[1]);
  assert.strictEqual(f.draft[3], f.original[3]);
});

test('moving an isolated group up shifts only that group and focuses its first row', () => {
  const f = fixture();
  f.move(3, -1);
  assert.deepEqual(f.draft.map(row => row.sourceIndex), [0, 1, 3, 2, 4]);
  assert.deepEqual(f.rendered, [2]);
  assert.strictEqual(f.draft[2], f.original[3]);
});

test('moving an outer group past the boundary is a no-op', () => {
  const f = fixture();
  f.move(1, -1);
  f.move(4, 1);
  assert.deepEqual(f.draft, f.original);
  assert.deepEqual(f.rendered, []);
});
