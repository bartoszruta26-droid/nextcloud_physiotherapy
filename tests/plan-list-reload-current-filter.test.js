/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const extract = (startToken, endToken) => {
 const start = source.indexOf(startToken);
 const end = source.indexOf(endToken, start);
 assert.ok(start >= 0 && end > start);
 return source.slice(start, end);
};

test('reloading plans applies the current filter and ignores an older response', async () => {
 const requests = [];
 const output = {children: [], replaceChildren(){this.children = [];}};
 const count = {textContent: ''};
 const search = {value: 'pierwszy'};
 const context = {
  window: {}, root:{dataset:{}}, loadTicket: 0, api: '/fixture-plans', output, planCount: count, planSearch: search,
  req(url) {
   assert.equal(url, '/fixture-plans');
   return new Promise(resolve => requests.push(resolve));
  },
  el(parent, tag, textContent) {
   const node = {tag, textContent, dataset: {}, children: []};
   parent.children.push(node);
   return node;
  },
  button() {},
 };
 const load = vm.runInNewContext(
  extract(' function filterPlans()', " planSearch.addEventListener('input'") + '\n' +
  extract(' function showPlanSummary(', ' function downloadText(') + extract(' async function load()', " form.addEventListener('submit'") + '\nload;', context);
 const stale = load();
 const fresh = load();
 search.value = 'bursztyn';
 const fixture = title => ({id: 'fixture-'+title, title, description: '', items: []});
 requests[1]([fixture('Granat'), fixture('Bursztyn')]);
 await fresh;
 const cards = () => output.children.map(card => [card.children[0].textContent, card.hidden]);
 assert.deepEqual(cards(), [['Granat', true], ['Bursztyn', false]]);
 assert.equal(count.textContent, 'Konspekty: 1 / 2');

 requests[0]([fixture('Spóźniona odpowiedź')]);
 await stale;
 assert.deepEqual(cards(), [['Granat', true], ['Bursztyn', false]]);
 assert.equal(count.textContent, 'Konspekty: 1 / 2');
 assert.equal(search.value, 'bursztyn');
});
