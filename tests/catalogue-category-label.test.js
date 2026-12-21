/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');
const filter=require('../js/catalogue-filter.js');

const source=fs.readFileSync(require.resolve('../js/catalogue.js'),'utf8');
const start=source.indexOf(' function render(){');
const end=source.indexOf(' async function refresh()', start);
const labels=source.match(/^ const labels = .*;$/m)?.[0];
assert.ok(start>=0&&end>start&&labels);

function renderedCategory(category){
 const list={children:[],replaceChildren(){this.children=[];}};
 const field=()=>({value:''});
 const rows=[{id:'sample',title:'Próba',category,editable:false}];
 const render=vm.runInNewContext(labels+'\n'+source.slice(start,end)+'\nrender',{
  rows,pageIndex:0,area:'',list,search:field(),filter:field(),region:field(),difficulty:field(),
  scope:field(),equipment:{checked:false},sort:field(),prev:{},next:{},count:{},
  document:{activeElement:null},PhysioCatalogueFilter:filter,
  add(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;},
 });
 render();
 const card=list.children[0];
 assert.equal(card.children[0].text,'Próba');
 return card.children[1].text;
}

test('recognized catalogue categories keep their regular display names',()=>{
 assert.deepEqual(['gymnastics','fitness','rehabilitation'].map(renderedCategory),
   ['Gimnastyka','Fitness','Rehabilitacja']);
});

test('missing categories show a readable neutral fallback',()=>{
 for(const category of [null,undefined,'','  ',42,{},[]]){
  assert.equal(renderedCategory(category),'Kategoria nieznana');
 }
});

test('an unfamiliar category stays literal without looking up an inherited property',()=>{
 for(const category of ['próba rozszerzenia','constructor','toString']){
  assert.equal(renderedCategory(category),category);
 }
});
