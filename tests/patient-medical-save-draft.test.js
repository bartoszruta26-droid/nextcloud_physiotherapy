/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(" mf.addEventListener('submit'");
const end=source.indexOf('\n const historySelect=',start);
assert.ok(start>=0&&end>start);
function fixture(){
 let handler,resolve,reject,resets=0,loads=0;
 const elements=Object.fromEntries(Object.entries({kind:'visit',eventDate:'2000-01-01',body:'Synthetic',corrects:''}).map(([k,value])=>[k,{value}]));
 const submit={disabled:false},ms={},patient={id:'fixture',revision:1},details={};
 const mf={elements,querySelector:()=>submit,addEventListener(_,fn){handler=fn;}};
 vm.runInNewContext('let medicalPatient=patient;\n'+source.slice(start,end),{patient,mf,ms,readDetails:()=>({...details}),req:()=>new Promise((a,b)=>{resolve=a;reject=b;}),clearBodyHistory(){},clearHistory(){},clearAudit(){},resetEntry(){resets++;},loadMedical:async()=>{},load:async()=>{loads++;}});
 return {elements,details,submit,ms,patient,fire:()=>handler({preventDefault(){}}),resolve:(response={revision:2})=>resolve(response),reject:()=>reject(Error('synthetic failure')),resets:()=>resets,loads:()=>loads};
}
for(const [field,value] of [['body','New draft'],['kind','history'],['eventDate','2000-01-02']]){
 test('save preserves changed '+field,async()=>{const h=fixture();const p=h.fire();h.elements[field].value=value;h.resolve();await p;assert.equal(h.elements[field].value,value);assert.equal(h.resets(),0);assert.equal(h.patient.revision,2);assert.equal(h.loads(),1);assert.equal(h.submit.disabled,false);});
}
test('save preserves changed details',async()=>{const h=fixture();const p=h.fire();h.details.metric='Synthetic';h.resolve();await p;assert.equal(h.resets(),0);});
test('unchanged draft resets after save',async()=>{const h=fixture();const p=h.fire();h.resolve();await p;assert.equal(h.resets(),1);assert.equal(h.patient.revision,2);});
test('failed save preserves draft and revision',async()=>{const h=fixture();const p=h.fire();h.reject();await p;assert.equal(h.resets(),0);assert.equal(h.patient.revision,1);assert.equal(h.submit.disabled,false);});

for(const [label,response] of [['null',null],['missing',{}],['string',{revision:'2'}],['equal',{revision:1}],['older',{revision:0}],['fraction',{revision:2.5}],['unsafe',{revision:Number.MAX_SAFE_INTEGER+1}]]){
 test('unconfirmed revision '+label+' preserves draft',async()=>{
  const h=fixture();const p=h.fire();h.resolve(response);await p;
  assert.equal(h.resets(),0);assert.equal(h.patient.revision,1);assert.equal(h.loads(),0);
  assert.equal(h.submit.disabled,false);assert.match(h.ms.textContent,/Nie potwierdzono rewizji/);
 });
}
