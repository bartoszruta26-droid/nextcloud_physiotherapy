/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {filterRows} = require('../js/catalogue-filter.js');

const records = Object.freeze([
  Object.freeze({
    id: 'kodtylkoa', title: 'Próba Żółta', description:'Alfa', equipment:'Guma',
    instructions:'Próba Kąt', updatedAt:203,
    fixtureDetails: Object.freeze({label:'etykietawewnetrzna'}),
  }),
  Object.freeze({
    id: 'kodtylkob', title:'Próba Żółta', description:'Kąt', equipment:'Piłka',
    instructions:'Próba Beta', updatedAt:204,
  }),
]);

test('catalogue intersects words from distinct visible fields without changing the labels', () => {
  const result = filterRows(records,{search:'  ZOLTA \t GUMA KĄT \n'.normalize('NFD')});
  assert.deepEqual(result,[records[0]]);
  assert.equal(result[0].title,'Próba Żółta');
  assert.equal(result[0].instructions,'Próba Kąt');
  assert.deepEqual(filterRows(records,{search:'zolcia guma'}),[]);
});

test('catalogue text search does not match an internal ID, timestamp or extra object', () => {
  for(const search of ['kodtylkoa','203','etykietawewnetrzna','zolta kodtylkoa']) {
    assert.deepEqual(filterRows(records,{search}),[],search);
  }
  assert.equal(filterRows(records,{search:'guma'}).length,1);
});
