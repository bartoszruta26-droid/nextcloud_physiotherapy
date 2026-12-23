/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' function renderMedical(){'),end=src.indexOf('\n medicalFilter.addEventListener',start);
assert.ok(start>=0&&end>start);
function render(rows){
 const ml={children:[],replaceChildren(){this.children=[];}},ms={};
 const state={ml,ms,medicalRows:rows,medicalPatient:{archived:true},medicalFilter:{value:''},detailFields:{},
  el(parent,tag,text){const node={tag,text,children:[]};parent.children.push(node);return node;}};
 vm.runInNewContext(src.slice(start,end)+'\nrenderMedical();',state);
 return {articles:ml.children,status:ms.textContent};
}
const row=(kind,details,id)=>({kind,details,id,eventDate:'2000-02-29',createdAt:946684800,sequence:1,body:'Fikcyjna treść '+id});
for(const key of ['bergItems','barthelItems','dashItems','odiItems']){
 test('invalid '+key+' does not hide the rest of the documentation',()=>{
  const result=render([row('functional_scale',{[key]:42},'bad'),row('visit',{},'next')]);
  assert.equal(result.articles.length,2);
  assert.ok(result.articles[0].children.some(n=>n.text==='Nieprawidłowy format listy odpowiedzi.'));
  assert.ok(result.articles[0].children.some(n=>n.text==='Fikcyjna treść bad'));
  assert.ok(result.articles[1].children.some(n=>n.text==='Fikcyjna treść next'));
  assert.equal(result.status,'Widoczne wpisy: 2 / 2 na stronie');
 });
}
test('valid text is still displayed',()=>{
 const r=render([row('functional_scale',{bergItems:'1,2'},'valid')]);
 assert.ok(r.articles[0].children.some(n=>n.text==='Berg · Zadanie 1 – 1 · Zadanie 2 – 2'));
 assert.ok(!r.articles[0].children.some(n=>n.text==='Nieprawidłowy format listy odpowiedzi.'));
});

