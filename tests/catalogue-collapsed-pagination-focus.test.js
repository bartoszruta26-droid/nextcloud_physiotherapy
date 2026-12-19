/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const filterApi = require('../js/catalogue-filter.js');

const source = readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = source.indexOf(' function render(){');
const end = source.indexOf(' async function refresh(){', start);
assert.ok(start >= 0 && end > start);

function fixture(focusedName, initialPage = 2) {
  const body = {};
  const document = {activeElement: body};
  const focusCalls = [];
  function control(name) {
    return {
      value: '', checked: false, _disabled: false,
      get disabled() { return this._disabled; },
      set disabled(value) {
        this._disabled = value;
        if (value && document.activeElement === this) document.activeElement = body;
      },
      focus() { document.activeElement = this; focusCalls.push(name); },
    };
  }
  const controls = Object.fromEntries(
    ['prev', 'next', 'search', 'filter', 'region', 'difficulty', 'scope', 'equipment', 'sort']
      .map(name => [name, control(name)]),
  );
  document.activeElement = controls[focusedName];
  const ctx = vm.runInNewContext(
    'let rows = [], pageIndex = ' + initialPage + ';\n' + source.slice(start, end) +
    '\n({replace(nextRows) { rows = nextRows; render(); }})',
    {document, PhysioCatalogueFilter: filterApi, area: '', count: {},
      list: {replaceChildren() {}}, add: () => ({}), labels: {}, ...controls},
  );
  return {ctx, controls, document, focusCalls};
}

for (const name of ['prev', 'next']) {
  test('restores focus to search when the last usable pager disappears: ' + name, () => {
    const {ctx, controls, document, focusCalls} = fixture(name);
    ctx.replace([]);
    assert.equal(controls.prev.disabled, true);
    assert.equal(controls.next.disabled, true);
    assert.equal(document.activeElement, controls.search);
    assert.deepEqual(focusCalls, ['search']);
  });
}

test('collapsing pagination does not move focus away from a filter', () => {
  const {ctx, controls, document, focusCalls} = fixture('filter');
  ctx.replace([]);
  assert.equal(document.activeElement, controls.filter);
  assert.deepEqual(focusCalls, []);
});

for (const [page, disabled, surviving] of [[2, 'next', 'prev'], [0, 'prev', 'next']]) {
  test('a refresh moves focus to the remaining page control: ' + surviving, () => {
    const {ctx, controls, document, focusCalls} = fixture(disabled, page);
    const rows = Array.from({length: 30}, (_, id) => ({id, title: 'Ćwiczenie ' + id}));
    ctx.replace(rows);
    assert.equal(controls[disabled].disabled, true);
    assert.equal(controls[surviving].disabled, false);
    assert.equal(document.activeElement, controls[surviving]);
    assert.deepEqual(focusCalls, [surviving]);
  });
}

test('a refresh does not refocus a paging button that stays available', () => {
  const {ctx, controls, document, focusCalls} = fixture('prev');
  ctx.replace(Array.from({length: 30}, (_, id) => ({id, title: 'Ćwiczenie ' + id})));
  assert.equal(controls.prev.disabled, false);
  assert.equal(document.activeElement, controls.prev);
  assert.deepEqual(focusCalls, []);
});
