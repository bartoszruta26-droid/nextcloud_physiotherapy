/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');
const catalogueFilter=require('../js/catalogue-filter.js');
const source=fs.readFileSync(require.resolve('../js/catalogue.js'),'utf8');
const start=source.indexOf(' function render(){');
const end=source.indexOf(' async function refresh()',start);
const labels=source.match(/^ const labels = .*;$/m)?.[0];
assert.ok(start>=0&&end>start&&labels);

function doseLine(values){
 const list={children:[],replaceChildren(){this.children=[];}};
 const field=()=>({value:''});
 const rows=[{id:'sample',title:'Fikcyjne ćwiczenie',category:'fitness',editable:false,...values}];
 const render=vm.runInNewContext(labels+'\n'+source.slice(start,end)+'\nrender',{
  rows,pageIndex:0,area:'',list,search:field(),filter:field(),region:field(),difficulty:field(),
  scope:field(),equipment:{checked:false},sort:field(),prev:{},next:{},count:{},
  document:{activeElement:null},PhysioCatalogueFilter:catalogueFilter,
  add(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;},
 });
 render();
 return list.children[0].children.find(node=>node.tag==='p'&&node.text.startsWith('Serie:')).text;
}

test('exercise catalogue card distinguishes explicit zero from a missing dose value',()=>{
 assert.equal(doseLine({sets:0,repetitions:4,durationSeconds:0}),
  'Serie: 0 | Powtórzenia: 4 | Czas: 0 s | Przerwa: brak danych');
});
test('exercise catalogue card does not invent a numeric dose from malformed values',()=>{
 assert.equal(doseLine({sets:null,repetitions:'2',durationSeconds:-1,restSeconds:1.5}),
  'Serie: brak danych | Powtórzenia: brak danych | Czas: brak danych | Przerwa: brak danych');
});
test('exercise catalogue card keeps recognized durations in seconds',()=>{
 assert.equal(doseLine({sets:2,repetitions:5,durationSeconds:30,restSeconds:15}),
  'Serie: 2 | Powtórzenia: 5 | Czas: 30 s | Przerwa: 15 s');
});
