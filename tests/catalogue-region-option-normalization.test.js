/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {filterRows, regions} = require('../js/catalogue-filter.js');

const rows = Object.freeze([
  Object.freeze({id:'elbow-a', title:'Fikcyjne ćwiczenie 10', bodyRegion:'  Łokieć  '}),
  Object.freeze({id:'elbow-b', title:'Fikcyjne ćwiczenie 2', bodyRegion:'LOKIEC'}),
  Object.freeze({id:'knee', title:'Fikcyjne ćwiczenie 1', bodyRegion:'Kolano'}),
  Object.freeze({id:'blank', title:'Bez okolicy A', bodyRegion:' \t '}),
  Object.freeze({id:'missing', title:'Bez okolicy B'}),
]);

test('region options group equivalent Polish spelling and keep the first readable label', () => {
  assert.deepEqual(regions(rows), ['Kolano', 'Łokieć']);
  assert.deepEqual(regions([...rows].reverse()), ['Kolano', 'LOKIEC']);
});

test('each spelling of an equivalent option selects the same rows in natural title order', () => {
  for (const region of ['Łokieć','LOKIEC','  łokieć\t','Łokiec\u0301']) {
    assert.deepEqual(filterRows(rows,{region}).map(row=>row.id), ['elbow-b','elbow-a']);
  }
  assert.deepEqual(filterRows(rows,{region:'Kolano'}).map(row=>row.id), ['knee']);
});
