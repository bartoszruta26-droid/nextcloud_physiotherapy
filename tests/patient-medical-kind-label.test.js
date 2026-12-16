/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function renderMedical(){');
const end=source.indexOf('\n medicalFilter.addEventListener',start);
assert.ok(start>=0&&end>start);
for(const kind of ['toString','constructor','__proto__','unknown','visit']){
 test('medical label for '+kind,()=>{
  const ml={children:[],replaceChildren(){this.children=[];}};
  const ms={};
  const render=vm.runInNewContext(source.slice(start,end)+'\nrenderMedical',{
   ml,ms,medicalPatient:{archived:true},medicalFilter:{value:''},detailFields:{},
   medicalRows:[{kind,eventDate:'2000-01-01',createdAt:0,sequence:1,id:'synthetic',body:'Fixture'}],
   el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;}
  });
  render();
  assert.equal(ml.children[0].children[0].text,(kind==='visit'?'Wizyta':'Wpis')+' · 2000-01-01');
  assert.equal(ms.textContent,'Widoczne wpisy: 1 / 1 na stronie');
 });
}
