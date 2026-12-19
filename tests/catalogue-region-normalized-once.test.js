/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/catalogue-filter.js'),'utf8');
test('the selected region is normalized once while preserving filtering and natural order',()=>{
 const box={module:{exports:{}}};
 vm.runInNewContext(`
  const original=String.prototype.toLocaleLowerCase;
  let queryUses=0;
  String.prototype.toLocaleLowerCase=function(...args){
   if(String(this)==='  ŁOKIEĆ  ')queryUses++;
   return original.apply(this,args);
  };
  ${source}
  globalThis.queryUses=()=>queryUses;
 `,box);
 const docs=[
  {id:'f',title:'Próba 12',bodyRegion:'Łokieć'},
  {id:'b',title:'Próba 2',bodyRegion:'łokieć'},
  {id:'a',title:'Próba 1',bodyRegion:'L O K I E C'},
  {id:'z',title:'Próba 3',bodyRegion:[]}
 ];
 const selected=box.module.exports.filterRows(docs,{region:'  ŁOKIEĆ  '});
 assert.deepEqual(Array.from(selected,x=>x.id),['b','f']);
 assert.equal(box.queryUses(),1);
 assert.deepEqual(Array.from(box.module.exports.filterRows(docs,{region:''}),x=>x.id),['a','b','z','f']);
 assert.equal(box.queryUses(),1);
});
test('a whitespace-only active region is not treated as an inactive region',()=>{
 const {filterRows}=require('../js/catalogue-filter.js');
 const rows=[{id:'a',title:'A',bodyRegion:''},{id:'b',title:'B',bodyRegion:'Bark'},{id:'c',title:'C'}];
 assert.deepEqual(filterRows(rows,{region:' \t '}).map(x=>x.id),['a']);
 assert.deepEqual(filterRows(rows,{region:''}).map(x=>x.id),['a','b','c']);
});
