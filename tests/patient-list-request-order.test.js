'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' async function load(){');
const end=source.indexOf('\n search.addEventListener',start);
assert.ok(start>=0&&end>start,'missing list loader');

function harness(){
 const pending=[],status={},prev={},next={};
 let renders=0;
 const req=url=>new Promise((resolve,reject)=>pending.push({url,resolve,reject}));
 const api=vm.runInNewContext(`
   let rows=[],offset=0,loadTicket=0,pageLoaded=false;
   ${source.slice(start,end)}
   ({load,setOffset(next){offset=next},seen(){return rows}})
 `,{req,status,prev,next,render(){renders++;}});
 return {...api,pending,status,prev,next,renderCount:()=>renders};
}

test('late error from the old page cannot replace a successful new result',async()=>{
 const p=harness();
 const first=p.load().catch(error=>{p.status.textContent=error.message;});
 p.setOffset(100);
 const second=p.load();
 assert.deepEqual(p.pending.map(r=>r.url),['?offset=0','?offset=100']);
 const newer=[{id:'synthetic'}];
 p.pending[1].resolve(newer);
 await second;
 const notice=p.status.textContent;
 p.pending[0].reject(new Error('stale request'));
 await first;
 assert.equal(p.status.textContent,notice);
 assert.equal(p.seen(),newer);
});

test('the failure of the currently selected page is still reported',async()=>{
 const p=harness();
 const current=p.load();
 p.pending[0].reject(new Error('synthetic current failure'));
 await assert.rejects(current,/synthetic current failure/);
});

test('late successful response cannot overwrite the confirmed page or its controls',async()=>{
 const p=harness();
 const first=p.load();
 p.setOffset(100);
 const second=p.load();
 assert.deepEqual(p.pending.map(r=>r.url),['?offset=0','?offset=100']);
 const newer=[{id:'fixture-new-page'}];
 p.pending[1].resolve(newer);
 await second;
 const notice=p.status.textContent;
 assert.equal(p.seen(),newer);
 assert.equal(p.prev.disabled,false);
 assert.equal(p.next.disabled,true);
 assert.equal(p.renderCount(),1);

 const older=Array.from({length:100},(_,i)=>({id:'fixture-old-'+i}));
 p.pending[0].resolve(older);
 await first;
 assert.equal(p.seen(),newer);
 assert.equal(p.prev.disabled,false);
 assert.equal(p.next.disabled,true);
 assert.equal(p.status.textContent,notice);
 assert.equal(p.renderCount(),1);
});

test('a fresh attempt for the same offset owns the result even if it fails',async()=>{
 const p=harness();
 const earlier=p.load();
 const newer=p.load().catch(error=>{p.status.textContent=error.message;});
 assert.deepEqual(p.pending.map(r=>r.url),['?offset=0','?offset=0']);
 p.pending[1].reject(new Error('Błąd fikcyjnego odczytu'));
 await newer;
 p.pending[0].resolve([{id:'outdated'}]);
 await earlier;
 assert.equal(p.status.textContent,'Błąd fikcyjnego odczytu');
 assert.equal(p.seen().length,0);
 assert.equal(p.renderCount(),0);

 const retry=p.load();
 const fresh=[{id:'fixture-from-explicit-retry'}];
 p.pending[2].resolve(fresh);
 await retry;
 assert.equal(p.seen(),fresh);
 assert.equal(p.renderCount(),1);
 assert.equal(p.prev.disabled,true);
 assert.equal(p.next.disabled,true);
});
