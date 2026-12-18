/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {regions,filterRows}=require('../js/catalogue-filter.js');

const rows=[
 {id:'a',title:'Fikcyjna A',bodyRegion:' Łokieć '},
 {id:'b',title:'Fikcyjna B',bodyRegion:{toString:null}},
 {id:'c',title:'Fikcyjna C',bodyRegion:['lokiec']},
 {id:'d',title:'Fikcyjna D',bodyRegion:123},
 {id:'e',title:'Fikcyjna E',bodyRegion:null},
 {id:'f',title:'Fikcyjna F',bodyRegion:'lokiec'},
];

test('the catalogue offers only actual text regions from mixed records',()=>{
 assert.deepEqual(regions(rows),['Łokieć']);
});

test('the region filter skips malformed fields without losing matching rows',()=>{
 assert.deepEqual(filterRows(rows,{region:'ŁOKIEC'}).map(x=>x.id),['a','f']);
 assert.deepEqual(filterRows(rows).map(x=>x.id),['a','b','c','d','e','f']);
});
