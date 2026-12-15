/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' async function loadMedical(');
const end=src.indexOf('\n function renderMedical()',start);
assert.ok(start>=0&&end>start);
test('failed medical page retains confirmed records and allows retry of the same offset',async()=>{
 const initial=Array.from({length:50},(_,i)=>({id:'synthetic-'+i}));
 const last=[{id:'synthetic-last'}];
 const requests=[];
 let response=initial,fail=false;
 const ctx=vm.createContext({
  req:async route=>{requests.push(route);if(fail)throw Error('offline');return response;},
  mp:{disabled:true},mn:{disabled:true},ms:{},
  renderMedical(){},
 });
 vm.runInContext('let medicalPatient={id:"synthetic"},medicalTicket=0,medicalOffset=0,medicalRows=[];'+src.slice(start,end)+';globalThis.loadPage=loadMedical;globalThis.snapshot=()=>({medicalRows,medicalOffset,prev:mp.disabled,next:mn.disabled});',ctx);
 await ctx.loadPage(0);
 assert.equal(ctx.snapshot().medicalRows,initial);
 fail=true;
 await assert.rejects(ctx.loadPage(50),/offline/);
 assert.equal(ctx.snapshot().medicalOffset,0);
 assert.equal(ctx.snapshot().medicalRows,initial);
 assert.equal(ctx.snapshot().prev,true);
 assert.equal(ctx.snapshot().next,false);
 fail=false;
 for(const malformed of [null,{},[null],Array.from({length:51},()=>({}))]){
  response=malformed;
  await assert.rejects(ctx.loadPage(50),/Nieprawidłowa odpowiedź dokumentacji/);
  assert.equal(ctx.snapshot().medicalOffset,0);
  assert.equal(ctx.snapshot().medicalRows,initial);
  assert.equal(ctx.snapshot().next,false);
 }
 response=last;
 await ctx.loadPage(50);
 assert.equal(ctx.snapshot().medicalOffset,50);
 assert.equal(ctx.snapshot().medicalRows,last);
 assert.equal(ctx.snapshot().prev,false);
 assert.equal(ctx.snapshot().next,true);
 assert.deepEqual(requests,['/synthetic/medical?offset=0',...Array(6).fill('/synthetic/medical?offset=50')]);
});
