/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf("button(a,'Archiwizuj',async()=>");
const end=src.indexOf(");}else{button(a,'Przywróć'",start);
assert.ok(start>=0&&end>start);
const action=src.slice(start+"button(a,'Archiwizuj',".length,end);
for(const [initial,selected,resetExpected] of [['fixture-A','fixture-A',1],['fixture-A','fixture-B',0],['fixture-B','fixture-B',0],['','',0]]){
 test('archive preserves unrelated draft '+JSON.stringify([initial,selected]),async()=>{
  let finish,resets=0,loads=0,closes=0;
  const calls=[];
  const fields=['givenName','familyName','birthDate','phone','email'];
  const form={elements:{id:{value:initial},revision:{value:'4'},...Object.fromEntries(fields.map(k=>[k,{value:''}]))},reset(){resets++;}};
  const archive=vm.runInNewContext('('+action+')',{
   r:{id:'fixture-A',revision:4},
   fields,form,medicalPatient:{id:'fixture-A'},
   confirm:()=>true,
   req:(...args)=>{calls.push(JSON.parse(JSON.stringify(args)));return new Promise(resolve=>finish=resolve);},
   closeMedical(){closes++;},load:async()=>{loads++;}
  });
  const pending=archive();
  form.elements.id.value=selected;
  finish({ok:true});
  await pending;
  assert.deepEqual(calls,[['/fixture-A/archive','POST',{revision:4}]]);
  assert.equal(resets,resetExpected);
  assert.equal(closes,1);
  assert.equal(loads,1);
 });
}
