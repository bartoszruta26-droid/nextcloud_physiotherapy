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

