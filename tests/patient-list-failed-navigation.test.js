/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' async function load(){');
const end=source.indexOf("\n form.addEventListener('submit'",start);
assert.ok(start>=0&&end>start,'missing list controls');

test('failed next and previous pages retry from the still confirmed page',async()=>{
 const pending=[],status={},handlers={};
 let rendered;
 const control=id=>({addEventListener(_,cb){handlers[id]=cb;}});
 const prev=control('prev'),next=control('next');
 const api=vm.runInNewContext(`
   let rows=[],offset=0,loadTicket=0,pageLoaded=false;
   const render=()=>observe(rows,pageLoaded);
   ${source.slice(start,end)}
   ({load,offset:()=>offset})
 `,{status,prev,next,search:control('search'),state:control('state'),
     observe(rows,loaded){rendered={rows,loaded};},
     req:url=>new Promise((resolve,reject)=>pending.push({url,resolve,reject}))});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 const first=Array.from({length:100},(_,i)=>({id:'first-'+i}));
 const second=Array.from({length:100},(_,i)=>({id:'second-'+i}));
 const initial=api.load();
 pending[0].resolve(first);
 await initial;

 handlers.next();
 pending[1].reject(Error('synthetic next failure'));
 await settle();
 assert.match(status.textContent,/synthetic next failure/);
 assert.equal(api.offset(),0);
 assert.equal(rendered.rows,first);
 assert.equal(prev.disabled,true);
 assert.equal(next.disabled,false);
 handlers.search();
 assert.equal(rendered.loaded,true);

 handlers.next();
 assert.equal(pending[2].url,'?offset=100');
 pending[2].resolve(second);
 await settle();
 assert.equal(api.offset(),100);
 assert.equal(rendered.rows,second);
 assert.equal(prev.disabled,false);

 handlers.prev();
 pending[3].reject(Error('synthetic previous failure'));
 await settle();
 assert.match(status.textContent,/synthetic previous failure/);
 assert.equal(rendered.rows,second);
 assert.equal(api.offset(),100);
 handlers.prev();
 assert.equal(pending[4].url,'?offset=0');
 pending[4].resolve(first);
 await settle();
 assert.equal(api.offset(),0);
 assert.equal(rendered.rows,first);
 assert.deepEqual(pending.map(r=>r.url),['?offset=0','?offset=100','?offset=100','?offset=0','?offset=0']);
});
