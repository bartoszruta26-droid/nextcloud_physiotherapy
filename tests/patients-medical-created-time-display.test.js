/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function renderMedical(){');
const end=source.indexOf('\n medicalFilter.addEventListener',start);
assert.ok(start>=0&&end>start);

function renderDates(savedTimes){
 const ml={children:[],replaceChildren(){this.children=[];}},ms={};
 const render=vm.runInNewContext(source.slice(start,end)+'\nrenderMedical',{
  ml,ms,medicalPatient:{archived:true},medicalFilter:{value:''},detailFields:{},
  medicalRows:savedTimes.map((createdAt,i)=>({
   id:'fixture-'+i,kind:'visit',eventDate:'2000-02-29',createdAt,sequence:i+1,body:'Fikcyjny wpis',
  })),
  el(parent,tag,text){const node={tag,text,children:[]};parent.children.push(node);return node;},
 });
 render();
 return ml.children.map(a=>[a.children[0].text,a.children.find(x=>x.text?.includes(' · nr ')).text]);
}

test('absent or invalid save time is never presented as epoch or Invalid Date',()=>{
 const inputs=[undefined,null,'',' ',false,'brak',{},[],Infinity,9e15];
 assert.deepEqual(renderDates(inputs),inputs.map((_,i)=>[
  'Wizyta · 2000-02-29','Nie podano czasu zapisu · nr '+(i+1),
 ]));
});

test('explicit numeric zero and existing numeric timestamps retain normal rendering',()=>{
 const inputs=[0,951782400,'951782400'];
 assert.deepEqual(renderDates(inputs),inputs.map((value,i)=>[
  'Wizyta · 2000-02-29','Zapis: '+new Date(Number(value)*1000).toLocaleString()+' · nr '+(i+1),
 ]));
});
