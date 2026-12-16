/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const filter = require('../js/catalogue-filter.js');

const source = fs.readFileSync(path.join(__dirname, '../js/catalogue.js'), 'utf8');
const start = source.indexOf(' async function refresh(){');
const end = source.indexOf('\n', start);
assert.ok(start >= 0 && end > start);

test('catalogue refresh follows the same normalized region, then defaults if it disappears', async () => {
 const region = {
  value: 'Łokieć',
  options: [{value: 'Łokieć'}],
  replaceChildren() { this.options = []; this.value = ''; },
 };
 const messages = [];
 const renderStates = [];
 const fixture = (id, title, bodyRegion) => ({id, title, bodyRegion});
 const queued = [
  [fixture('1', 'A', 'LOKIEC'), fixture('2', 'B', 'Kark')],
  [fixture('3', 'C', 'Kark')],
 ];
 const context = {
  refreshTicket: 0, rows: [], region, PhysioCatalogueFilter: filter,
  request: async () => queued.shift(),
  notify: message => messages.push(message),
  add(parent, type, textContent) {
   assert.equal(type, 'option');
   const option = {textContent};
   parent.options.push(option);
   return option;
  },
  render() {
   renderStates.push({
    selected: region.value,
    visible: filter.filterRows(context.rows, {region: region.value}).map(row => row.id),
   });
  },
 };
 const refresh = vm.runInNewContext(source.slice(start, end) + '\nrefresh;', context);
 await refresh();
 assert.equal(region.value, 'LOKIEC');
 assert.deepEqual(region.options.map(o => o.value), ['', 'Kark', 'LOKIEC']);
 await refresh();
 assert.equal(region.value, '');
 assert.deepEqual(region.options.map(o => o.value), ['', 'Kark']);
 assert.deepEqual(renderStates, [
  {selected: 'LOKIEC', visible: ['1']},
  {selected: '', visible: ['3']},
 ]);
 assert.deepEqual(messages, ['Liczba ćwiczeń: 2', 'Liczba ćwiczeń: 1']);
});
