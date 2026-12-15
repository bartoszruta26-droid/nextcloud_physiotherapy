/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' let confirmedPage=false;');
const end=source.indexOf('\n const foldToggle=',start);
assert.ok(start>=0&&end>start);
test('malformed patient list does not replace last confirmed page',async()=>{
 const initial=Array.from({length:100},(_,i)=>({id:'fixture-'+i,givenName:'Synthetic',familyName:'Fixture'}));
 let response=initial;
 const requests=[];
 const context=vm.createContext({
  req:async route=>{requests.push(route);return response;},
  render:()=>{},
  status:{},prev:{},next:{}
 });
 vm.runInContext('let rows=[],offset=0,loadTicket=0,pageLoaded=false;'+source.slice(start,end)+';globalThis.loadPage=loadPage;globalThis.snapshot=()=>({rows,offset,pageLoaded,confirmedPage,prev:prev.disabled,next:next.disabled});',context);
 await context.loadPage(0);
 assert.equal(context.snapshot().rows,initial);
 for(const malformed of [null,{},'invalid',[null],[[]],Array.from({length:101},()=>({}))]){
  response=malformed;
  await assert.rejects(context.loadPage(100),/Nieprawidłowa odpowiedź kartoteki/);
  const state=context.snapshot();
  assert.equal(state.rows,initial);
  assert.equal(state.offset,0);
  assert.equal(state.pageLoaded,true);
  assert.equal(state.confirmedPage,true);
  assert.equal(state.prev,true);
  assert.equal(state.next,false);
 }
 response=[{id:'fixture-last',givenName:'Synthetic',familyName:'Last'}];
 await context.loadPage(100);
 assert.equal(context.snapshot().offset,100);
 assert.equal(context.snapshot().rows,response);
 assert.equal(context.snapshot().next,true);
 assert.equal(requests.length,8);
});
