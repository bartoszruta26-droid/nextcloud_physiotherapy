/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/patients.js'), 'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf(' async function load()', start);
assert.ok(start >= 0 && end > start);

test('archive status and text search intersect without moving or changing records', () => {
 const list = {children: [], replaceChildren(){this.children = [];}};
 const search = {value: 'opaska', dataset: {foldDiacritics: 'false'}};
 const state = {value: 'all'};
 const rows = [
  {id: 'a', givenName: 'Fikcyjna', familyName: 'Opaska', archived: false},
  {id: 'b', givenName: 'Fikcyjna', familyName: 'Opaska', archived: true},
  {id: 'c', givenName: 'Fikcyjna', familyName: 'Okrąg', archived: true},
 ];
 const before = JSON.stringify(rows);
 const render = vm.runInNewContext(source.slice(start, end) + '\nrender;', {
  list, search, state, rows, pageLoaded: true,
  el(parent, tag, textContent) {
   const node = {tag, textContent, children: []};
   parent.children.push(node);
   return node;
  },
  button(parent, textContent) { parent.children.push({tag: 'button', textContent}); },
 });
 const status = () => list.children.map(card => card.children[1].textContent);
 render();
 assert.deepEqual(status(), ['Aktywny', 'Archiwalny']);

 state.value = 'archived';
 render();
 assert.deepEqual(status(), ['Archiwalny']);
 assert.deepEqual(list.children[0].children.filter(n => n.tag === 'button').map(n => n.textContent),
  ['Dokumentacja', 'Przywróć']);

 state.value = 'active';
 render();
 assert.deepEqual(status(), ['Aktywny']);
 assert.deepEqual(list.children[0].children.filter(n => n.tag === 'button').map(n => n.textContent),
  ['Dokumentacja', 'Edytuj', 'Archiwizuj']);

 search.value = 'okrąg';
 render();
 assert.equal(list.children.length, 1);
 assert.equal(list.children[0].textContent, 'Na tej stronie nie ma kartotek pasujących do filtrów.');
 assert.equal(JSON.stringify(rows), before);
});
