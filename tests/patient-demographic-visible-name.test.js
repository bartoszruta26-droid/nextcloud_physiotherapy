/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(" form.addEventListener('submit'");
const end=src.indexOf('\n globalThis.PatientProgramSource',start);
assert.ok(start>=0&&end>start);
function setup(id=''){
 const values={id:{value:id},revision:{value:id?'7':''},givenName:{value:'Próba'},familyName:{value:'Przykład'}};
 const attempts=[],focus=[],status={},button={disabled:false};
 let submit,resets=0,loads=0;
 for(const key of ['givenName','familyName'])values[key].focus=()=>focus.push(key);
 vm.runInNewContext(src.slice(start,end),{
  form:{elements:values,querySelector:()=>button,addEventListener(_,fn){submit=fn;},reset(){resets++;}},
  fields:['givenName','familyName'],status,
  async req(route,method,data){attempts.push([route,method,JSON.parse(JSON.stringify(data))]);},
  async load(){loads++;}
 });
 return {values,status,button,attempts,focus,counts:()=>[resets,loads],send:()=>submit({preventDefault(){}})};
}
for (const [key,label,id] of [['givenName','imię',''],['familyName','nazwisko','existing-fixture']]){
 test('invisible '+key+' focuses only that field and does not send',async()=>{
  for(const value of ['\u00a0\u2003','\u200b\u200d',' \u202f\u2060','\u0009']){
   const h=setup(id);
   h.values[key].value=value;
   await h.send();
   assert.deepEqual(h.focus,[key]);
   assert.equal(h.button.disabled,false);
   assert.match(h.status.textContent,new RegExp(label));
   assert.deepEqual(h.attempts,[]);
   assert.deepEqual(h.counts(),[0,0]);
   assert.equal(h.values[key].value,value);
  }
 });
}
test('correction permits one normal save and keeps visible Unicode intact',async()=>{
 for(const id of ['', 'existing-fixture']){
  const h=setup(id);
  h.values.givenName.value='\u200d';
  await h.send();
  h.values.givenName.value='Łucja\u00a0Druga';
  await h.send();
  assert.equal(h.attempts.length,1);
  assert.deepEqual(h.attempts[0],id
   ?['/existing-fixture','PUT',{patient:{givenName:'Łucja\u00a0Druga',familyName:'Przykład'},revision:7}]
   :['','POST',{patient:{givenName:'Łucja\u00a0Druga',familyName:'Przykład'}}]);
  assert.deepEqual(h.counts(),[1,1]);
  assert.equal(h.status.textContent,'Zapisano.');
 }
});
