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
