/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const filter = require('../js/catalogue-filter.js');

const source = readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = source.indexOf(' function changePage(delta');
const end = source.indexOf("\n get('catalogue-reset')", start);
assert.ok(start >= 0 && end > start);

function fixture() {
  const rows = Array.from({length: 52}, (_, id) => ({id}));
  const document = {activeElement: null};
  const focus = [];
  function button(name) {
    return {
      disabled: false,
      addEventListener(event, action) { this[event] = action; },
      focus() { document.activeElement = this; focus.push(name); },
    };
  }
  const prev = button('previous'), next = button('next'), search = button('search');
  const pages = [];
  const state = vm.runInNewContext(`
    let pageIndex = 0;
    function render() {
      const page = filter.page(rows, pageIndex);
      pageIndex = page.current;
      pages.push(page.current);
      prev.disabled = page.current === 0;
      next.disabled = page.current + 1 >= page.pages;
    }
    render();
    ${source.slice(start, end)}
    ({ pageIndex: () => pageIndex })
  `, {rows, document, filter, prev, next, pages});
  return {document, focus, pages, state, prev, next, search};
}

test('keyboard focus follows a still-usable paging control in both directions', () => {
  const f = fixture();
  f.next.focus();
  f.next.click();
  assert.equal(f.state.pageIndex(), 1);
  assert.equal(f.document.activeElement, f.next);
  f.next.click();
  assert.equal(f.state.pageIndex(), 2);
  assert.equal(f.next.disabled, true);
  assert.equal(f.document.activeElement, f.prev);
  f.prev.click();
  assert.equal(f.state.pageIndex(), 1);
  assert.equal(f.document.activeElement, f.prev);
  f.prev.click();
  assert.equal(f.prev.disabled, true);
  assert.equal(f.document.activeElement, f.next);
  assert.deepEqual(f.pages, [0, 1, 2, 1, 0]);
  assert.deepEqual(f.focus, ['next', 'previous', 'next']);
});

test('paging that did not own focus leaves the search field focused', () => {
  const f = fixture();
  f.search.focus();
  f.next.click();
  f.next.click();
  assert.equal(f.next.disabled, true);
  assert.equal(f.state.pageIndex(), 2);
  assert.equal(f.document.activeElement, f.search);
  assert.deepEqual(f.focus, ['search']);
});
