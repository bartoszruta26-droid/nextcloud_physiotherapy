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

{
const historyStart=source.indexOf(" function validHistory(");
const historyEnd=source.indexOf("\n historySelect.addEventListener",historyStart);
assert.ok(historyStart>=0&&historyEnd>historyStart,'missing history loader');
function historyFixture(response){
 let click,renders=0,requests=0;
 const historyStatus={textContent:''},historySelect={disabled:true,children:[]};
 const context={document:{getElementById(){return {addEventListener(_,fn){click=fn;}};}},historyStatus,historySelect,
  clearHistory(){historySelect.children=[];historySelect.disabled=true;},
  req:async()=>{requests++;return response;},
  renderHistory(){renders++;},
  el(parent){const o={};parent.children.push(o);return o;}};
 vm.runInNewContext('let medicalPatient={id:"synthetic"},historyTicket=0,historyGroups=[];\n'+source.slice(historyStart,historyEnd),context);
 return {click:()=>click(),historyStatus,historySelect,renders:()=>renders,requests:()=>requests};
}
const incompleteMessage='Historia niekompletna — nie pokazujemy częściowych wyników.';
const failureMessage='Nie można pobrać historii.';
for(const [name,response,message] of [
 ['limit reached',{complete:false,groups:[],excluded:0},incompleteMessage],
 ['incomplete with partial groups',{complete:false,groups:[{metric:'Synthetic'}],excluded:0},incompleteMessage],
 ['missing completion flag',{groups:[],excluded:0},failureMessage],
 ['nonboolean completion',{complete:1,groups:[],excluded:0},failureMessage],
 ['invalid group collection',{complete:true,groups:{},excluded:0},failureMessage],
 ['string excluded count',{complete:true,groups:[],excluded:'0'},failureMessage],
 ['negative excluded count',{complete:true,groups:[],excluded:-1},failureMessage],
 ['null response',null,failureMessage],
])test('history response: '+name,async()=>{
 const h=historyFixture(response);await h.click();assert.equal(h.historyStatus.textContent,message);assert.equal(h.historySelect.disabled,true);assert.equal(h.historySelect.children.length,0);assert.equal(h.renders(),0);assert.equal(h.requests(),1);
});
test('history response: valid empty result',async()=>{const h=historyFixture({complete:true,groups:[],excluded:0});await h.click();assert.equal(h.renders(),1);assert.equal(h.historySelect.disabled,true);assert.equal(h.historyStatus.textContent,'Porównywalne grupy: 0; wyłączone wpisy: 0. Bez interpretacji klinicznej.');});
test('history response: valid synthetic group',async()=>{const h=historyFixture({complete:true,groups:[syntheticGroup()],excluded:1});await h.click();assert.equal(h.renders(),1);assert.equal(h.historySelect.disabled,false);assert.equal(h.historySelect.children.length,1);assert.equal(h.historyStatus.textContent,'Porównywalne grupy: 1; wyłączone wpisy: 1. Bez interpretacji klinicznej.');});

function syntheticGroup(){
 return {metric:'Synthetic',unit:'deg',method:'Fixture',side:'',bodyRegion:'',
  points:[{date:'2024-02-29',value:'2',sequence:0},{date:'2024-02-29',value:'4',sequence:1}],
  summary:{count:2,first:'2',last:'4',difference:2,minimum:2,maximum:4,mean:3,median:3,sampleSd:Math.sqrt(2)}};
}
for(const [name,change] of Object.entries({
 date:g=>g.points[0].date='2023-02-29',decimal:g=>g.points[0].value='2e0',
 sequence:g=>g.points[1].sequence=0,order:g=>g.points.reverse(),
 statistics:g=>g.summary.mean=4,missing:g=>delete g.summary,
 duplicate:(_,groups)=>groups.push(syntheticGroup()),crossGroup:(_,groups)=>groups.push({...syntheticGroup(),side:'L'}),
 scale:g=>{delete g.side;delete g.bodyRegion;Object.assign(g,{kind:'functional_scale',version:'1',unit:'pkt',minimum:'0',maximum:'3',context:''});}
}))test('history rejects '+name,async()=>{
 const groups=[syntheticGroup()];change(groups[0],groups);
 const h=historyFixture({complete:true,groups,excluded:0});await h.click();
 assert.equal(h.historyStatus.textContent,failureMessage);assert.equal(h.renders(),0);assert.equal(h.historySelect.children.length,0);
});
}

{
const auditStart=source.indexOf(' async function loadAudit(){'),auditEnd=source.indexOf("\n document.getElementById('medical-audit-load')",auditStart);
assert.ok(auditStart>=0&&auditEnd>auditStart);
function auditFixture(response){
 const auditList={children:[],replaceChildren(){this.children=[];}},auditStatus={},auditPrev={},auditNext={};
 function el(parent,tag,text){const n={tag,text,children:[]};parent.children.push(n);return n;}
 const load=vm.runInNewContext('let medicalPatient={id:"synthetic"},auditTicket=0,auditOffset=0;\n'+source.slice(auditStart,auditEnd)+'\nloadAudit',{auditList,auditStatus,auditPrev,auditNext,el,req:async()=>response});
 return {load,auditList,auditStatus,auditPrev,auditNext};
}
const row={action:'create',actor:'fixture',occurredAt:1700000000};
for(const [name,response] of [
 ['invalid page flag',{items:[row],hasMore:'false'}],
 ['too many entries',{items:Array(51).fill(row),hasMore:false}],
 ['sparse entries',{items:Array(2),hasMore:false}],
 ['late malformed entry',{items:[row,null],hasMore:false}],
 ['invalid actor',{items:[{...row,actor:null}],hasMore:false}],
 ['invalid time',{items:[{...row,occurredAt:'1700000000'}],hasMore:false}],
 ['out-of-range date',{items:[{...row,occurredAt:9000000000000}],hasMore:false}],
 ['missing action',{items:[{...row,action:''}],hasMore:false}]
])test('audit rejects '+name,async()=>{const h=auditFixture(response);await h.load();assert.equal(h.auditStatus.textContent,'Nie można odczytać audytu.');assert.equal(h.auditList.children.length,0);assert.equal(h.auditNext.disabled,true);});
test('audit renders valid entries',async()=>{const h=auditFixture({items:[row],hasMore:true});await h.load();assert.equal(h.auditList.children[0].children[0].text,'Utworzenie');assert.equal(h.auditNext.disabled,false);});
test('audit unknown action displays literal label',async()=>{const h=auditFixture({items:[{...row,action:'toString'}],hasMore:false});await h.load();assert.equal(h.auditList.children[0].children[0].text,'toString');});
}

test('three overlapping page requests retain only the newest confirmed result',async()=>{
 for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  const h=harness(),promises=[];
  for(const offset of [0,100,200]){h.setOffset(offset);promises.push(h.load());}
  const latest=[{id:'synthetic-latest'}];
  for(const i of order){h.pending[i].resolve(i===2?latest:[{id:'obsolete-'+i}]);await promises[i];}
  assert.equal(h.seen(),latest);
  assert.equal(h.renderCount(),1);
  assert.equal(h.prev.disabled,false);
  assert.equal(h.next.disabled,true);
 }
});
