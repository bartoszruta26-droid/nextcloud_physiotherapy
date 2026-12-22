/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf(' async function load(){', start);
assert.ok(start >= 0 && end > start);

for (const fold of [false, true]) {
  test('directory search keeps the displayed and preferred given names as alternatives: ' + fold, () => {
    const rows = [
      {id: 'synthetic-a', givenName: 'Żółta', preferredName: 'Łączna', familyName: 'Próba', archived: true},
      {id: 'synthetic-b', givenName: 'Żółta', familyName: 'Inna', archived: true},
    ];
    const list = {children: [], replaceChildren() { this.children = []; }};
    const search = {value: '', dataset: {foldDiacritics: String(fold)}};
    const render = vm.runInNewContext(source.slice(start, end) + '\nrender', {
      list, rows, search, state: {value: 'all'}, pageLoaded: true, button() {},
      el(parent, tag, text) {
        const child = {tag, text, children: []};
        parent.children.push(child);
        return child;
      },
    });
    function headings(term) {
      search.value = term;
      render();
      return list.children.filter(x => x.tag === 'article').map(article => article.children[0].text);
    }
    const query = fold ? ['zolta proba', 'laczna proba', 'zolta laczna', 'proba inna']
                       : ['Żółta Próba', 'Łączna Próba', 'Żółta Łączna', 'Próba Inna'];
    assert.deepEqual(headings(query[0]), ['Żółta Próba']);
    assert.deepEqual(headings(query[1]), ['Żółta Próba']);
    assert.deepEqual(headings(query[2]), [], 'do not join alternative names into a synthetic person');
    assert.deepEqual(headings(query[3]), [], 'do not join names from different records');
    assert.deepEqual(headings(''), ['Żółta Próba', 'Żółta Inna']);
  });
}
