/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');
const start = source.indexOf(' function filterPlans()');
const end = source.indexOf("\n planSearch.addEventListener(", start);
const expression = source.match(/a\.dataset\.planSearch=([^;]+);/)?.[1];
assert.ok(start >= 0 && end > start && expression);

test('search normalizes both index and query while preserving labels and back-to-all count', () => {
  const fold = vm.runInNewContext('p => (' + expression + ')');
  const plans = [
    {title:'Żółta próba ２', description:'Neutralna notatka', items:[{title:'Krok A'}]},
    {title:'Zielona próba 3', description:'Inna notatka', items:[{title:'Krok B'}]},
  ];
  const children = plans.map(p => ({title:p.title, hidden:false, dataset:{planSearch:fold(p)}}));
  const planSearch = {value:''}, planCount = {};
  const filter = vm.runInNewContext(source.slice(start,end)+'\nfilterPlans', {
    output:{children}, planCount, planSearch,
  });
  for (const [query, flags, count] of [
    ['  Z\u0307ÓŁTA PRÓBA 2 ', [false,true], 'Konspekty: 1 / 2'],
    ['ｋｒｏｋ ｂ', [true,false], 'Konspekty: 1 / 2'],
    ['bez dopasowania', [true,true], 'Konspekty: 0 / 2'],
    ['  ', [false,false], 'Konspekty: 2 / 2'],
  ]) {
    planSearch.value = query;
    filter();
    assert.deepEqual(children.map(card=>card.hidden), flags);
    assert.equal(planCount.textContent,count);
    assert.deepEqual(children.map(card=>card.title), ['Żółta próba ２','Zielona próba 3']);
  }
});
