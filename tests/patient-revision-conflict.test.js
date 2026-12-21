const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const fields=src.match(/ const fields=\[[^\n]+/)[0];
const request=src.match(/ async function req\([^\n]+/)[0];
const start=src.indexOf(" form.addEventListener('submit'"),end=src.indexOf('\n function closeMedical',start);
assert.ok(start>=0&&end>start,'missing demographic form submit handler');

async function submit(http, afterFirst, beforeReply){
 let run, resets=0, reloads=0, bodyReads=0;
 const calls=[];
 const responses=Array.isArray(http)?[...http]:[http];
 const submitButton={disabled:false};
 const form={
  elements:Object.fromEntries(Object.entries({
   id:'fixture a',revision:'7',givenName:'Testowy',familyName:'Alfa',birthDate:'',phone:'',email:'',preferredName:'Polka',preferredLanguage:'polski',preferredContact:'in_person',
  }).map(([k,value])=>[k,{value}])),
  addEventListener(_type,fn){run=fn;},
  querySelector(){return submitButton;},
  reset(){resets++;},
 };
 const status={textContent:''};
 vm.runInNewContext(fields+'\n'+request+'\n'+src.slice(start,end),{
  api:'/fixture',form,status,OC:{requestToken:'offline-fixture'},
  load:async()=>{reloads++;},
  fetch:async(url,init)=>{calls.push([url,init.method,JSON.parse(init.body)]);const code=responses.shift();beforeReply?.(form);assert.ok(code,'unexpected automatic request');return {ok:code===200,status:code,json:async()=>{bodyReads++;return {ok:true,detail:'synthetic server detail'};}};},
 });
 const snapshot=()=>({calls,resets,reloads,bodyReads,status:status.textContent,form,submitButton});
 await run({preventDefault(){}});
 if(afterFirst){afterFirst(snapshot());await run({preventDefault(){}});}
 return snapshot();
}

test('a stale revision reports conflict without discarding the draft or retrying',async()=>{
 const state=await submit(409);
 assert.equal(state.status,'Nie zapisano kartoteki (HTTP 409). Mogła się zmienić albo jest niedostępna. Szkic pozostawiono; sprawdź bieżący stan przed ponownym zapisem.');
 assert.equal(state.calls.length,1);
 assert.deepEqual(state.calls[0].slice(0,2),['/fixture/fixture%20a','PUT']);
 assert.equal(state.calls[0][2].revision,7);
 assert.equal(state.form.elements.givenName.value,'Testowy');
 assert.equal(state.form.elements.revision.value,'7');
 assert.equal(state.resets,0);
 assert.equal(state.reloads,0);
 assert.equal(state.submitButton.disabled,false);
});

test('a confirmed save resets the form and refreshes once',async()=>{
 const state=await submit(200);
 assert.equal(state.status,'Zapisano.');
 assert.equal(state.bodyReads,1);
 assert.equal(state.calls.length,1);
 assert.equal(state.resets,1);
 assert.equal(state.reloads,1);
 assert.equal(state.submitButton.disabled,false);
});

test('a rejected write keeps the draft for an explicit new submit after a temporary error',async()=>{
 const state=await submit([503,200],first=>{
  assert.equal(first.status,'Błąd HTTP 503');
  assert.equal(first.calls.length,1);
  assert.equal(first.form.elements.givenName.value,'Testowy');
  assert.equal(first.form.elements.revision.value,'7');
  assert.equal(first.resets,0);
  assert.equal(first.reloads,0);
  assert.equal(first.submitButton.disabled,false);
 });
 assert.equal(state.calls.length,2);
 assert.deepEqual(state.calls[0],state.calls[1]);
 assert.equal(state.resets,1);
 assert.equal(state.reloads,1);
 assert.equal(state.status,'Zapisano.');
 assert.equal(state.submitButton.disabled,false);
});

test('conflict displays only the status and does not parse the server details',async()=>{
 const state=await submit(409);
 assert.equal(state.bodyReads,0);
 assert.equal(state.status,'Nie zapisano kartoteki (HTTP 409). Mogła się zmienić albo jest niedostępna. Szkic pozostawiono; sprawdź bieżący stan przed ponownym zapisem.');
 assert.ok(!state.status.includes('synthetic server detail'));
});

test('a late conflict does not describe the newly selected card as rejected',async()=>{
 const state=await submit(409,undefined,form=>{
  form.elements.id.value='fixture b';form.elements.revision.value='11';form.elements.givenName.value='Nowy szkic';
 });
 assert.equal(state.status,'Błąd HTTP 409');
 assert.equal(state.calls.length,1);
 assert.deepEqual(state.calls[0].slice(0,2),['/fixture/fixture%20a','PUT']);
 assert.equal(state.form.elements.id.value,'fixture b');
 assert.equal(state.form.elements.revision.value,'11');
 assert.equal(state.form.elements.givenName.value,'Nowy szkic');
 assert.equal(state.resets,0);
 assert.equal(state.reloads,0);
 assert.equal(state.bodyReads,0);
});
