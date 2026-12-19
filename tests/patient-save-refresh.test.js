'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(" form.addEventListener('submit'");
const end=src.indexOf('\n function closeMedical',start);
assert.ok(start>=0&&end>start);
test('a saved synthetic record stays confirmed if only the list refresh fails',async()=>{
 const calls=[],button={disabled:false},status={};let submit, resets=0;
 const form={elements:{id:{value:'fictional'},revision:{value:'4'},givenName:{value:'Demo'}},
  addEventListener(_event,fn){submit=fn;},querySelector(){return button;},reset(){resets++;}};
 async function req(url,method,body){calls.push({url,method,body});return {ok:true};}
 async function load(){throw Error('synthetic read error');}
 vm.runInNewContext(src.slice(start,end),{form,fields:['givenName'],status,req,load});
 await submit({preventDefault(){}});
 assert.equal(calls.length,1);
 assert.equal(calls[0].method,'PUT');
 assert.equal(calls[0].body.revision,4);
 assert.equal(resets,1);
 assert.equal(button.disabled,false);
 assert.equal(status.textContent,'Zapisano rekord, ale nie udało się odświeżyć listy.');
});

{
const medStart=src.indexOf(" mf.addEventListener('submit'");
const medEnd=src.indexOf('\n const historySelect',medStart);
assert.ok(medStart>=0&&medEnd>medStart);
function medFixture({patient={id:'a b',revision:4},kind='visit',writeFail=false,refreshFail=false}={}){
 let submit,finishes=[],requests=[],resets=0,loads=0,medicalLoads=0;const medicalOffsets=[];const button={disabled:false},ms={textContent:''};
 const mf={elements:{kind:{value:kind},eventDate:{value:'2024-01-01'},body:{value:'Synthetic'},corrects:{value:'target'}},addEventListener(_,fn){submit=fn;},querySelector(){return button;}};
 const api=vm.runInNewContext('let medicalPatient=initial,medicalOffset=50;\n'+src.slice(medStart,medEnd)+'\n({replace(value){medicalPatient=value;},offset:()=>medicalOffset,confirmOffset(value){medicalOffset=value;}})',{initial:patient,mf,ms,readDetails:()=>({}),req:(url,method,body)=>{requests.push({url,method,body});return new Promise((ok,no)=>{finishes.push(()=>writeFail?no(Error('write failed')):ok({revision:5}));});},clearBodyHistory(){},clearHistory(){},clearAudit(){},resetEntry(){resets++;},loadMedical:async offset=>{medicalLoads++;medicalOffsets.push(offset);if(refreshFail)throw Error('refresh failed');api.confirmOffset(offset);},load:async()=>{loads++;}});
 return {...api,button,ms,requests,patient,medicalOffsets,fire:()=>submit({preventDefault(){}}),finish:()=>{for(const fn of finishes.splice(0))fn();},resets:()=>resets,loads:()=>loads,medicalLoads:()=>medicalLoads};
}
test('medical submit cannot double write',async()=>{let h=medFixture();let p=h.fire();let q=h.fire();const count=h.requests.length;h.finish();await p;assert.equal(count,1);await q;});
test('medical button remains locked while writing',async()=>{let h=medFixture();let p=h.fire();assert.equal(h.button.disabled,true);h.finish();await p;assert.equal(h.button.disabled,false);});
test('successful append updates revision and resets once',async()=>{let h=medFixture();let p=h.fire();h.finish();await p;assert.equal(h.patient.revision,5);assert.equal(h.resets(),1);assert.equal(h.offset(),0);assert.deepEqual(h.medicalOffsets,[0]);assert.equal(h.medicalLoads(),1);assert.equal(h.loads(),1);assert.equal(h.ms.textContent,'Dodano nowy wpis.');});
test('confirmed append distinguished from refresh failure',async()=>{let h=medFixture({refreshFail:true});let p=h.fire();h.finish();await p;assert.equal(h.patient.revision,5);assert.equal(h.resets(),1);assert.equal(h.ms.textContent,'Dodano wpis, ale nie udało się odświeżyć dokumentacji.');assert.equal(h.offset(),50);assert.deepEqual(h.medicalOffsets,[0]);assert.equal(h.button.disabled,false);});
test('write failure keeps draft and unlocks',async()=>{let h=medFixture({writeFail:true});let p=h.fire();h.finish();await p;assert.equal(h.resets(),0);assert.equal(h.patient.revision,4);assert.match(h.ms.textContent,/write failed/);assert.equal(h.button.disabled,false);});
test('write failure permits retry',async()=>{let h=medFixture({writeFail:true});let p=h.fire();h.finish();await p;let q=h.fire();assert.equal(h.requests.length,2);h.finish();await q;});
test('no patient prevents append',async()=>{let h=medFixture({patient:null});await h.fire();assert.equal(h.requests.length,0);});
test('archived patient prevents append',async()=>{let h=medFixture({patient:{id:'x',archived:true}});await h.fire();assert.equal(h.requests.length,0);});
test('switch patient during write leaves new panel alone',async()=>{let h=medFixture();let p=h.fire();h.replace({id:'other',revision:2});h.finish();await p;assert.equal(h.resets(),0);assert.equal(h.ms.textContent,'');assert.equal(h.medicalLoads(),0);});
test('correction preserves target and revision',async()=>{let h=medFixture({kind:'correction'});let p=h.fire();assert.deepEqual(JSON.parse(JSON.stringify(h.requests[0])),{url:'/a%20b/medical',method:'POST',body:{revision:4,entry:{kind:'correction',eventDate:'2024-01-01',body:'Synthetic',corrects:'target',details:{}}}});h.finish();await p;});
}

test('edit encodes the synthetic record ID and resets only after a confirmed write',async()=>{
 const calls=[],button={disabled:false},status={};let submit,resets=0,resolveWrite;
 const write=new Promise(resolve=>{resolveWrite=resolve;});
 const form={elements:{id:{value:'demo/za ż?%'},revision:{value:'7'},givenName:{value:'Fikcja'}},
  addEventListener(_event,fn){submit=fn;},querySelector(){return button;},reset(){resets++;}};
 function req(url,method,body){calls.push({url,method,body});return write;}
 async function load(){calls.push({refresh:true});}
 vm.runInNewContext(src.slice(start,end),{form,fields:['givenName'],status,req,load});
 const done=submit({preventDefault(){}});
 assert.equal(button.disabled,true);
 assert.equal(resets,0);
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'/demo%2Fza%20%C5%BC%3F%25');
 assert.equal(calls[0].method,'PUT');
 assert.equal(calls[0].body.patient.givenName,'Fikcja');
 assert.equal(calls[0].body.revision,7);
 resolveWrite({ok:true});
 await done;
 assert.equal(resets,1);
 assert.equal(calls.length,2);
 assert.equal(calls[1].refresh,true);
 assert.equal(button.disabled,false);
 assert.equal(status.textContent,'Zapisano.');
});
