/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {regions,filterRows}=require('../js/catalogue-filter.js');

test('catalogue region ties have one order across refreshed source permutations',()=>{
 const rows=[
  {id:'p0',title:'Fikcyjne ćwiczenie 0',bodyRegion:'Strefa 002'},
  {id:'p1',title:'Fikcyjne ćwiczenie 1',bodyRegion:'Strefa 02'},
  {id:'p2',title:'Fikcyjne ćwiczenie 2',bodyRegion:'Strefa 2'},
  {id:'p3',title:'Fikcyjne ćwiczenie 3',bodyRegion:'Strefa 10'},
 ];
 const ordered=['Strefa 002','Strefa 02','Strefa 2','Strefa 10'];
 for(const permutation of [[3,2,1,0],[1,3,2,0],[2,0,3,1],[0,2,1,3]]){
  const fresh=permutation.map(i=>rows[i]);
  assert.deepEqual(regions(fresh),ordered);
  for(const [i,region] of ordered.entries()){
   assert.deepEqual(filterRows(fresh,{region}).map(row=>row.id),['p'+i]);
  }
 }
});

test('deterministic ties do not change the first displayed spelling of a duplicate',()=>{
 assert.deepEqual(regions([{bodyRegion:'  Łydka  '},{bodyRegion:'lydka'},{bodyRegion:'Strefa 2'}]),
                  ['Łydka','Strefa 2']);
});
