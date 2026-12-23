/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start = source.indexOf(' function searchKey(');
const end = source.indexOf('\n form.addEventListener(',start);
assert.ok(start >= 0 && end > start);

function fixture(offset) {
 const document={activeElement:null,getElementById(){return null;}};
 const status={}, requests=[];
 const pending=[],rendered=[];
 function control(value='') {
  const c={value,disabled:false,focus(){document.activeElement=c;},addEventListener(type,fn){c[type]=fn;}};
  return c;
 }
 const prev=control(),next=control(),search=control('absent'),state=control('all');
 vm.runInNewContext('let rows=[],offset='+offset+',loadTicket=0,pageLoaded=false;\n'+source.slice(start,end),{
   document,status,prev,next,search,state,button(){},
   list:{replaceChildren(){rendered.length=0;},dataset:{restricted:'yes'}},
   el(_parent,tag,text){if(text!==undefined)rendered.push([tag,text]);return {};},
   req:url=>{requests.push(url);return new Promise((resolve,fail)=>{pending.push({resolve,fail});});}
 });
 return {document,prev,next,search,status,requests,rendered,fail(message,index=pending.length-1){pending[index].fail(Error(message));},deliverRaw(rows,index=pending.length-1){pending[index].resolve(rows);},deliver(count,index=pending.length-1){
  pending[index].resolve(Array.from({length:count},(_,i)=>({id:'fixture-'+i,givenName:'Test',archived:false})));
 }};
}
test('last page moves focus from disabled Next to available Previous',async()=>{
 const f=fixture(0); f.next.focus();
 const run=f.next.click(); f.deliver(0); await run;
 assert.deepEqual(f.requests,['?offset=100']);
 assert.equal(f.next.disabled,true);
 assert.equal(f.document.activeElement,f.prev);
});
test('first full page moves focus from disabled Previous to Next',async()=>{
 const f=fixture(100); f.prev.focus();
 const run=f.prev.click(); f.deliver(100); await run;
 assert.deepEqual(f.requests,['?offset=0']);
 assert.equal(f.prev.disabled,true);
 assert.equal(f.document.activeElement,f.next);
});
test('while navigation is pending, do not steal focus moved to search',async()=>{
 const f=fixture(0); f.next.focus();
 const run=f.next.click(); f.search.focus(); f.deliver(0); await run;
 assert.equal(f.next.disabled,true);
 assert.equal(f.document.activeElement,f.search);
});

test('after a failed page, retry updates status without returning focus from search',async()=>{
 const f=fixture(0); f.next.focus();
 const first=f.next.click();
 f.fail('synthetic next failure'); await first;
 assert.equal(f.status.textContent,'synthetic next failure');
 assert.equal(f.next.disabled,false);
 assert.equal(f.document.activeElement,f.next);

 const retry=f.next.click();
 f.search.focus();
 f.deliver(0); await retry;
 assert.deepEqual(f.requests,['?offset=100','?offset=100']);
 assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 0');
 assert.equal(f.next.disabled,true);
 assert.equal(f.prev.disabled,false);
 assert.equal(f.document.activeElement,f.search);
});

test('a late retry cannot displace the newer page announcement or keyboard focus',async()=>{
 for(const outcome of ['success','failure']){
  const f=fixture(100);f.next.focus();
  const first=f.next.click();
  f.fail('first synthetic error');await first;
  assert.equal(f.status.textContent,'first synthetic error');

  const older=f.next.click();
  f.prev.focus();
  const newer=f.prev.click();
  f.search.focus();
  f.deliver(100,2);await newer;
  assert.deepEqual(f.requests,['?offset=200','?offset=200','?offset=0']);
  assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 100');
  assert.equal(f.prev.disabled,true);
  assert.equal(f.next.disabled,false);
  assert.equal(f.document.activeElement,f.search);

  if(outcome==='success')f.deliver(0,1);
  else f.fail('late synthetic error',1);
  await older;
  assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 100',outcome);
  assert.equal(f.prev.disabled,true,outcome);
  assert.equal(f.next.disabled,false,outcome);
  assert.equal(f.document.activeElement,f.search,outcome);
 }
});

test('invalid page keeps the last confirmed offset and allows a focused retry',async()=>{
 const f=fixture(100);f.next.focus();
 const setup=f.next.click();f.deliver(100);await setup;
 const first=f.next.click();f.deliverRaw([{id:'synthetic-valid'},null]);await first;
 assert.equal(f.status.textContent,'Nieprawidłowa odpowiedź kartoteki');
 assert.equal(f.prev.disabled,false);
 assert.equal(f.next.disabled,false);
 assert.equal(f.document.activeElement,f.next);
 const retry=f.next.click();f.deliver(0);await retry;
 assert.deepEqual(f.requests,['?offset=200','?offset=300','?offset=300']);
 assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 0');
 assert.equal(f.next.disabled,true);
 assert.equal(f.document.activeElement,f.prev);
});

test('empty first page hands focus to search only if focused Previous was disabled',async()=>{
 for(const focusMoves of [false,true]){
  const f=fixture(100);f.prev.focus();
  const reversal=f.prev.click();
  const independent= { id:'synthetic-independent-control' };
  if(focusMoves)f.document.activeElement=independent;
  f.deliver(0);await reversal;
  assert.deepEqual(f.requests,['?offset=0']);
  assert.equal(f.prev.disabled,true);
  assert.equal(f.next.disabled,true);
  assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 0');
  assert.equal(f.document.activeElement,focusMoves?independent:f.search);
 }
});

test('changing the local query while a page is pending filters the new snapshot without moving focus',async()=>{
 const f=fixture(0);f.next.focus();
 const run=f.next.click();
 f.search.focus();f.search.value='Test';f.search.input();
 f.deliver(100);await run;
 assert.deepEqual(f.requests,['?offset=100']);
 assert.equal(f.rendered.filter(([tag])=>tag==='h3').length,100);
 assert.equal(f.document.activeElement,f.search);
 assert.equal(f.next.disabled,false);
 assert.equal(f.status.textContent,'Załadowano rekordy na stronie: 100');
 f.search.value='absent';f.search.input();
 assert.equal(f.rendered.filter(([tag])=>tag==='h3').length,0);
 assert.deepEqual(f.rendered,[['p','Na tej stronie nie ma kartotek pasujących do filtrów.']]);
 assert.equal(f.next.disabled,false);
 assert.equal(f.document.activeElement,f.search);
 assert.deepEqual(f.requests,['?offset=100']);
});
