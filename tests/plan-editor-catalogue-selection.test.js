/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');

test('refresh keeps the current exercise when it is still editable',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 const refresh=source.match(/ async function refreshCatalogue\(\)\{[\s\S]*?(?=\n function draftSignature\()/)?.[0];
 assert.ok(refresh);
 let finish, current='old';
 const options=[];
 const chooser={
  get value(){return current;},
  set value(value){current=value;},
  replaceChildren(){options.length=0;current='';}
 };
 const sandbox=vm.createContext({
  exercises:'/fixture',
  chooser,catalogue:[],catalogueTicket:0,refreshTemplateControls(){},
  req:()=>new Promise(resolve=>{finish=resolve;}),
  el:(parent,tag,title)=>{
   assert.equal(parent,chooser);assert.equal(tag,'option');
   const option={title,set value(value){if(options.length===1)current=value;this.id=value;}};
   options.push(option);return option;
  }
 });
 const run=vm.runInContext(refresh+'\nrefreshCatalogue',sandbox);
 const row=(id,editable=true)=>({id,title:'Próba '+id,editable});
 let pending=run();
 chooser.value='active'; // The user changed selection during the request.
 finish([row('first'),row('active'),row('hidden',false)]);
 await pending;
 assert.equal(chooser.value,'active');
 assert.deepEqual(options.map(x=>x.id),['first','active']);
 for(const malformed of [null,{},[null],[{}],[{id:'wrong',title:'Wrong',editable:'true'}]]){
  pending=run();
  finish(malformed);
  await assert.rejects(pending,/Nieprawidłowa odpowiedź katalogu ćwiczeń/);
  assert.equal(chooser.value,'active');
  assert.deepEqual(options.map(x=>x.id),['first','active']);
  assert.deepEqual(Array.from(sandbox.catalogue,x=>x.id),['first','active']);
 }
 pending=run();
 finish([row('first'),row('active',false)]);
 await pending;
 assert.equal(chooser.value,'first');
 assert.deepEqual(options.map(x=>x.id),['first']);
 pending=run();finish([]);await pending;
 assert.equal(chooser.value,'');
 assert.deepEqual(options,[]);
});

test('owned atlas choices are merged once and stale responses cannot replace local choices',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
 const refresh=source.slice(source.indexOf(' async function refreshCatalogue()'),source.indexOf(' function draftSignature()'));
 const local={id:'a'.repeat(32),editable:true,title:'Local'};
 const atlas={id:'b'.repeat(32),editable:true,title:'Exercise'};
 const labels=[];
 let read=()=>[atlas,atlas,{...atlas,id:local.id},{...atlas,id:'c'.repeat(32),editable:false}];
 const sandbox=vm.createContext({
  exercises:'/local',api:'/plans',document:{getElementById:()=>({dataset:{api:'/enabled'}})},
  chooser:{replaceChildren(){labels.length=0;}},catalogue:[],catalogueTicket:0,status:{},
  refreshTemplateControls(){},el(parent,tag,label){labels.push(label);return {};},
  req(url){if(url==='/local')return [local];assert.equal(url,'/plans/atlas');return read();}
 });
 const run=vm.runInContext(refresh+'\nrefreshCatalogue',sandbox);
 await run();
 assert.deepEqual(labels,['Local','[Atlas] Exercise']);
 assert.equal(sandbox.catalogue[1].title,'Exercise');
 let finish;
 read=()=>new Promise(resolve=>{finish=resolve;});
 const stale=run();
 await Promise.resolve();
 read=()=>{throw Error('offline');};
 await run();
 finish([atlas]);await stale;
 assert.deepEqual(labels,['Local']);
 assert.match(sandbox.status.textContent,/Atlas niedostępny/);
});
