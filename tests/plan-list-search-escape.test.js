/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
const start=source.indexOf(' function filterPlans(');
const wiring=source.indexOf(" planSearch.addEventListener('input',filterPlans);",start);
assert.ok(start>=0&&wiring>start);
const section=source.slice(start,wiring)+source.slice(wiring).match(
 /^ planSearch\.addEventListener\('input',filterPlans\);(?:\n planSearch\.addEventListener\('keydown',[\s\S]*?\n \}\);)?/
)?.[0];

function fixture(value='LUB'){
 const handlers={};
 const planSearch={value,addEventListener(type,fn){handlers[type]=fn;}};
 const rows=['próba', 'lubię ćwiczenia'].map(planSearch=>({dataset:{planSearch},hidden:false}));
 const planCount={textContent:''};
 vm.runInNewContext(section,{planSearch,output:{children:rows},planCount});
 handlers.input();
 return {planSearch,rows,planCount,send(changes={}){
  assert.equal(typeof handlers.keydown,'function','the plan list has its own Escape handler');
  let prevented=0;
  handlers.keydown({key:'Escape',preventDefault(){prevented++;},...changes});
  return prevented;
 }};
}

test('Escape clears the plan search and shows all previously loaded rows',()=>{
 const h=fixture();
 assert.equal(h.planCount.textContent,'Konspekty: 1 / 2');
 assert.deepEqual(h.rows.map(row=>row.hidden),[true,false]);
 assert.equal(h.send(),1);
 assert.equal(h.planSearch.value,'');
 assert.deepEqual(h.rows.map(row=>row.hidden),[false,false]);
 assert.equal(h.planCount.textContent,'Konspekty: 2 / 2');
 assert.equal(h.send(),0);
});

test('modified, composed, already consumed and unrelated keys are left alone',()=>{
 for(const option of ['isComposing','altKey','ctrlKey','metaKey','shiftKey','defaultPrevented']){
  const h=fixture();
  assert.equal(h.send({[option]:true}),0);
  assert.equal(h.planSearch.value,'LUB');
  assert.equal(h.planCount.textContent,'Konspekty: 1 / 2');
 }
 const h=fixture();
 assert.equal(h.send({key:'Tab'}),0);
 assert.equal(h.planSearch.value,'LUB');
});
