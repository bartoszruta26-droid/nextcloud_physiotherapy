/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const filter = require('../js/catalogue-filter.js');
const source = fs.readFileSync(require.resolve('../js/catalogue.js'), 'utf8');
const start = source.indexOf(' async function refresh(){');
const end = source.indexOf('\n form.addEventListener', start);
assert.ok(start >= 0 && end > start);

function deferred() {
 let resolve;
 const promise = new Promise(done => { resolve = done; });
 return {promise, resolve};
}

test('an older catalogue response cannot restore stale options or results', async () => {
 const older = deferred();
 const newer = deferred();
 const region = {value: 'Łokieć', options: [], replaceChildren() { this.options = []; this.value = ''; }};
 const messages = [];
 const seen = [];
 const requests = [older.promise, newer.promise];
 const context = {
  refreshTicket: 0, rows: [], region, PhysioCatalogueFilter: filter,
  request: () => requests.shift(),
  add(parent) { const option = {}; parent.options.push(option); return option; },
  notify(message) { messages.push(message); },
  render() { seen.push(context.rows.map(row => row.id)); },
 };
 const refresh = vm.runInNewContext(source.slice(start, end) + '\nrefresh;', context);
 const first = refresh();
 const second = refresh();
 newer.resolve([{id: 'new', bodyRegion: 'LOKIEC'}]);
 await second;
 older.resolve([{id: 'old-1', bodyRegion: 'Kark'}, {id: 'old-2', bodyRegion: 'Kark'}]);
 await first;
 assert.deepEqual(seen, [['new']]);
 assert.equal(region.value, 'LOKIEC');
 assert.deepEqual(region.options.map(option => option.value), ['', 'LOKIEC']);
 assert.deepEqual(messages, ['Liczba ćwiczeń: 1']);
});
