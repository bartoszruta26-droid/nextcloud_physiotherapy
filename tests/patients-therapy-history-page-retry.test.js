/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const vm=require('node:vm');

const source=readFileSync(join(__dirname,'../apps/nextcloud_patients/js/therapy-history.js'),'utf8');
function node(fragment=false){
 const n={children:[],textContent:'',disabled:false,fragment};
 n.append=(...items)=>n.children.push(...items.flatMap(i=>i.fragment?i.children:[i]));
 n.replaceChildren=(...items)=>{n.children=[];n.append(...items);};
 return n;
}
function fixture(){
 const results=node(),status=node(),next=node(),prev=node(),load=node();
 const entries={'[data-results]':results,output:status,'[data-next]':next,'[data-prev]':prev,'[data-load]':load};
 const panel={dataset:{url:'/synthetic/PATIENTID'},querySelector:key=>entries[key]};
 const document={getElementById:id=>id==='therapy-history'?panel:null,createElement:()=>node(),createDocumentFragment:()=>node(true)};
 const requests=[];
 const context={document,AbortController,URL,location:new URL('https://example.invalid/'),OC:{requestToken:'synthetic'},
  fetch:(url,opts)=>new Promise(resolve=>requests.push({offset:url.searchParams.get('offset'),signal:opts.signal,resolve}))};
 vm.runInNewContext(source,context);
 const reset=(a='a')=>context.PatientTherapyHistory.reset(a.repeat(32));
 reset();
 return {results,status,next,prev,load,requests,reset};
}
const row=revision=>({createdAt:0,revision,session:{status:'completed',items:[],plannedCount:0}});
const reply=(request,items,hasMore=false)=>request.resolve({ok:true,json:async()=>({items,hasMore})});
const sample=f=>f.results.children[0]?.children[1]?.textContent;

test('failed next page preserves the visible page and permits retry at the same offset',async()=>{
 const f=fixture(), p=f.load.onclick();reply(f.requests[0],[row(1)],true);await p;
 let q=f.next.onclick();
 assert.match(sample(f), /1 ·/);
 f.requests[1].resolve({ok:false});await q;
 assert.match(sample(f), /1 ·/);
 assert.match(f.status.textContent,/Nie można/);
 assert.equal(f.next.disabled,false);
 assert.equal(f.prev.disabled,true);
 q=f.next.onclick();assert.equal(f.requests[2].offset,'50');reply(f.requests[2],[row(2)]);await q;
 assert.match(sample(f),/2 ·/);assert.equal(f.prev.disabled,false);assert.equal(f.next.disabled,true);
});
test('a malformed later row cannot replace any part of the last successful page',async()=>{
 const f=fixture(), p=f.load.onclick();reply(f.requests[0],[row(1)],true);await p;
 const q=f.next.onclick();reply(f.requests[1],[row(2),{session:null}]);await q;
 assert.equal(f.results.children.length,1);
 assert.match(sample(f),/1 ·/);
 assert.equal(f.next.disabled,false);
});
test('switching charts clears the old page, offsets and controls before late responses',async()=>{
 const f=fixture(), p=f.load.onclick();reply(f.requests[0],[row(1)],true);await p;
 const q=f.next.onclick();f.reset('b');
 assert.equal(f.requests[1].signal.aborted,true);
 reply(f.requests[1],[row(2)]);await q;
 assert.equal(f.results.children.length,0);
 assert.equal(f.status.textContent,'');
 assert.equal(f.next.disabled,true);
 const fresh=f.load.onclick();assert.equal(f.requests[2].offset,'0');reply(f.requests[2],[]);await fresh;
 assert.match(f.status.textContent,/Brak sesji/);
});
test('a failed first page shows a message and does not enable paging',async()=>{
 const f=fixture(), p=f.load.onclick();f.requests[0].resolve({ok:false});await p;
 assert.equal(f.results.children.length,0);
 assert.match(f.status.textContent,/Nie można/);
 assert.equal(f.next.disabled,true);assert.equal(f.prev.disabled,true);
});

test('invalid continuation flags preserve the last confirmed page and offset',async()=>{
 for(const bad of [{hasMore:'false'},{hasMore:null},{hasMore:1},{}]){
  const f=fixture(), first=f.load.onclick();reply(f.requests[0],[row(1)],true);await first;
  const last=f.results.children[0];
  const pending=f.next.onclick();
  f.requests[1].resolve({ok:true,json:async()=>({items:[row(2)],...bad})});await pending;
  assert.equal(f.results.children[0],last);
  assert.match(f.status.textContent,/Nie można/);
  assert.equal(f.prev.disabled,true);
  assert.equal(f.next.disabled,false);
  const retry=f.next.onclick();
  assert.equal(f.requests[2].offset,'50');
  reply(f.requests[2],[row(3)],false);await retry;
  assert.match(sample(f),/3 ·/);
  assert.equal(f.prev.disabled,false);
  assert.equal(f.next.disabled,true);
 }
});
