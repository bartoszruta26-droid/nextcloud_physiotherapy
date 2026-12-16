/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {summary,createCopyFlow}=require('../js/plan-copy.js');
const originalId='a'.repeat(32),copyId='b'.repeat(32),exerciseId='c'.repeat(32);
const item=(extra={})=>({exerciseId,title:'Synthetic',section:'Main',notes:'Fixture',sets:1,repetitions:2,durationSeconds:3,restSeconds:4,...extra});
const plan=(extra={})=>({id:copyId,revision:1,title:'Example',description:'Fixture',items:[item()],...extra});
test('summary includes rests exactly as the player does',()=>assert.deepEqual(summary(plan({items:[item({sets:2}),item({section:'End',sets:0,durationSeconds:0})]})),{exercises:2,sections:2,steps:5,manualSteps:1,timedSeconds:14}));
test('section count is the contiguous group count',()=>assert.equal(summary(plan({items:[item(),item(),item({section:'B'}),item()]})).sections,3));
test('single final timed exercise has no trailing rest',()=>assert.deepEqual(summary(plan()),{exercises:1,sections:1,steps:1,manualSteps:0,timedSeconds:3}));
test('summary refuses malformed and out-of-range data',()=>{
 for(const data of [null,{items:[]},{items:Array(2)},plan({items:[item({sets:101})]}),plan({items:[item({durationSeconds:NaN})]}),plan({items:[item({restSeconds:-1})]})])assert.equal(summary(data),null);
});
function fixture(overrides={}){
 let stamp='initial',canOpen=true,opened=[],calls=0;
 const flow=createCopyFlow({duplicate:async id=>{calls++;assert.equal(id,originalId);return {id:copyId};},reload:async()=>[plan({id:originalId}),plan()],editorStamp:()=>stamp,mayOpen:()=>canOpen,open:p=>opened.push(p),...overrides});
 return {flow,opened,calls:()=>calls,change(){stamp='changed';},block(){canOpen=false;}};
}
test('exact returned copy is opened, not original',async()=>{const h=fixture();assert.equal(await h.flow.copy(originalId),'opened');assert.equal(h.opened[0].id,copyId);assert.equal(h.calls(),1);});
test('invalid source ID never sends duplicate request',async()=>{const h=fixture();assert.equal(await h.flow.copy('invalid'),'invalid');assert.equal(h.calls(),0);});
test('unknown or same ID receipt cannot open editor',async()=>{for(const receipt of [null,{id:'invalid'},{id:originalId}]){const h=fixture({duplicate:async()=>receipt});assert.equal(await h.flow.copy(originalId),'uncertain');assert.equal(h.opened.length,0);}});
test('uncertain request failure does not retry automatically',async()=>{let calls=0;const h=fixture({duplicate:async()=>{calls++;throw Error('fixture');}});assert.equal(await h.flow.copy(originalId),'uncertain');assert.equal(calls,1);});
test('confirmed copy with failed or stale reload is not reported as failed creation',async()=>{for(const reload of [async()=>{throw Error('fixture');},async()=>undefined,async()=>[],async()=>[plan(),plan()]]){const h=fixture({reload});assert.equal(await h.flow.copy(originalId),'saved-not-listed');assert.equal(h.opened.length,0);}});
test('unexpectedly edited copy or malformed snapshot does not auto-open',async()=>{for(const p of [plan({revision:2}),plan({items:[item({exerciseId:'invalid'})]}),plan({items:[item({repetitions:-1})]})]){const h=fixture({reload:async()=>[p]});assert.equal(await h.flow.copy(originalId),'saved-not-listed');}});
test('concurrent copy request is blocked while first request pending',async()=>{let release;const h=fixture({duplicate:()=>new Promise(resolve=>{release=resolve;})});const pending=h.flow.copy(originalId);assert.equal(await h.flow.copy(originalId),'busy');release({id:copyId});assert.equal(await pending,'opened');});
test('new editor contents during copy are not overwritten',async()=>{let release;const h=fixture({reload:()=>new Promise(resolve=>{release=resolve;})});const pending=h.flow.copy(originalId);await Promise.resolve();h.change();release([plan()]);assert.equal(await pending,'saved-not-opened');assert.equal(h.opened.length,0);});
test('busy editor preserves current changes after copy',async()=>{const h=fixture();h.block();assert.equal(await h.flow.copy(originalId),'saved-not-opened');assert.equal(h.opened.length,0);});
test('copy flow is reusable after an uncertain response',async()=>{let n=0;const h=fixture({duplicate:async()=>++n===1?null:{id:copyId}});assert.equal(await h.flow.copy(originalId),'uncertain');assert.equal(await h.flow.copy(originalId),'opened');});
test('editor failure still reports saved copy rather than retrying creation',async()=>{const h=fixture({open(){throw Error('fixture');}});assert.equal(await h.flow.copy(originalId),'saved-not-opened');assert.equal(h.calls(),1);});

test('editor uses the returned copy ID for later updates and retains source indexes',async()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const nodes=new Map();
 class Element{
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.value='';this.textContent='';this.disabled=false;this.events={};}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  before(){} setAttribute(){} focus(){} addEventListener(name,fn){this.events[name]=fn;}
  querySelector(){return this.submit;}
  reset(){for(const field of Object.values(this.elements??{}))field.value='';}
  async click(){if(!this.disabled)return this.events.click?.();}
  find(text){if(this.textContent===text)return this;for(const child of this.children){const found=child.find?.(text);if(found)return found;}return null;}
 }
 const document={getElementById(id){if(!nodes.has(id)){const e=new Element();e.id=id;nodes.set(id,e);}return nodes.get(id);},createElement(tag){return new Element(tag);}};
 const get=id=>document.getElementById(id),form=get('physio-plan-form');
 form.elements={id:new Element('input'),title:new Element('input'),description:new Element('textarea')};form.submit=new Element('button');
 get('physio-app').dataset={plansApi:'/plans',api:'/exercises'};
 const saved=[plan({id:originalId,revision:4,items:[item({section:'Warmup',instructions:'Saved instruction'})]})],writes=[];
 const window={PhysioSectionTemplates:require('../js/plan-section-templates.js'),PhysioPlanCopy:require('../js/plan-copy.js'),addEventListener(){}};
 const script=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 vm.runInNewContext(script,{document,window,OC:{requestToken:'fixture'},fetch:async(url,options)=>{
  if(options.method==='POST'&&url==='/plans/'+originalId+'/duplicate'){writes.push({url,method:options.method});saved.push({...saved[0],id:copyId,revision:1});return {ok:true,json:async()=>({id:copyId})};}
  if(options.method==='PUT'){writes.push({url,method:options.method,data:JSON.parse(options.body)});return {ok:true,json:async()=>({revision:2})};}
  return {ok:true,json:async()=>url==='/exercises'?[]:saved};
 },confirm:()=>true});
 await new Promise(resolve=>setImmediate(resolve));
 const list=get('physio-plan-list');assert.match(list.children[0].dataset.planSearch,/warmup/);
 assert.ok(list.children[0].find('Ćwiczenia: 1 • Sekcje: 1 • Kroki: 1 • odliczanie 0 min 3 s • bez czasu: 0'));
 await list.children[0].find('Utwórz kopię do edycji').click();
 assert.equal(form.elements.id.value,copyId);assert.equal(form.elements.title.value,'Example');assert.equal(get('physio-plan-items').children.length,1);
 form.elements.title.value='New title';await form.events.submit({preventDefault(){}});
 assert.equal(writes.length,2);assert.equal(writes[1].url,'/plans/'+copyId);assert.equal(writes[1].data.revision,1);assert.equal(writes[1].data.plan.items[0].sourceIndex,0);assert.equal(writes[1].data.plan.title,'New title');assert.equal(saved[0].id,originalId);
});
