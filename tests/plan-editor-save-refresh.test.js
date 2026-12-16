/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const source = fs.readFileSync(path.join(__dirname, '../js/plans.js'), 'utf8');

test('distinguish a confirmed save followed by a failed list refresh from a failed save', async () => {
  const elements = new Map(), writes = [];
  let reads = 0, resets = 0, rejectWrite = true, rejectRefresh = false;
  function element(tag = '') {
    return {tag, children:[], value:'', dataset:{}, textContent:'',
      append(x) { this.children.push(x); }, replaceChildren(){ this.children=[]; },
      before(){}, focus(){}, setAttribute(){},
      addEventListener(type, cb){ this[type]=cb; }};
  }
  function get(id) {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  }
  get('physio-app').dataset = {plansApi:'/fake-plans', api:'/fake-catalogue'};
  const form = get('physio-plan-form'), submit = element('button');
  form.elements = {id:element(), title:element(), description:element()};
  form.querySelector = () => submit;
  form.reset = () => {
    resets++;
    for (const field of Object.values(form.elements)) field.value = '';
  };
  vm.runInNewContext(source, {
    document:{getElementById:get, createElement:element}, window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},
    OC:{requestToken:'offline-fixture'},
    fetch:async (url, req) => {
      if (req.method === 'POST') {
        writes.push(JSON.parse(req.body).plan.title);
        return rejectWrite ? {ok:false,status:422} : {ok:true,json:async()=>({})};
      }
      if (url === '/fake-plans') {
        reads++;
        if (rejectRefresh) return {ok:false,status:503};
      }
      return {ok:true,json:async()=>[]};
    },
  });
  await new Promise(resolve => setImmediate(resolve));

  const status = get('physio-plan-status');
  const save = () => form.submit({preventDefault(){}});
  form.elements.title.value = 'Próba A';
  await save();
  assert.equal(form.elements.title.value, 'Próba A');
  assert.match(status.textContent, /422/);
  assert.doesNotMatch(status.textContent, /Zapisano/);
  assert.equal(resets, 0);
  assert.equal(reads, 1);

  rejectWrite = false;
  rejectRefresh = true;
  await save();
  assert.equal(form.elements.title.value, '');
  assert.equal(resets, 1);
  assert.equal(reads, 2);
  assert.equal(submit.disabled, false);
  assert.match(status.textContent, /^Zapisano konspekt, ale nie udało się odświeżyć listy\./);
  assert.deepEqual(writes, ['Próba A','Próba A']);

  rejectRefresh = false;
  form.elements.title.value = 'Próba B';
  await save();
  assert.equal(status.textContent, 'Zapisano konspekt');
  assert.deepEqual(writes, ['Próba A','Próba A','Próba B']);
});


test('submit guard remains active during write and refresh',async()=>{
 const start=source.indexOf(" form.addEventListener('submit'");
 const end=source.indexOf("\n const file=",start);
 assert.ok(start>=0&&end>start);
 let submit,writeDone,loadDone,writes=0,loads=0,resets=0,prevented=0;
 const b={disabled:false},status={textContent:''};
 const form={elements:{id:{value:''},title:{value:'Synthetic'},description:{value:''}},querySelector:()=>b,addEventListener(_,fn){submit=fn;}};
 vm.runInNewContext(source.slice(start,end),{form,status,api:'/fixture',revision:0,draft:[],draftSignature:()=> 'unchanged',req(){writes++;return new Promise(ok=>writeDone=ok);},reset(){resets++;},load(){loads++;return new Promise(ok=>loadDone=ok);}});
 const fire=()=>submit({preventDefault(){prevented++;}});
 const first=fire();await fire();assert.equal(writes,1);assert.equal(b.disabled,true);
 writeDone();await new Promise(setImmediate);await fire();
 assert.equal(writes,1);assert.equal(loads,1);assert.equal(resets,1);assert.equal(b.disabled,true);
 loadDone();await first;assert.equal(b.disabled,false);assert.equal(prevented,3);
 const second=fire();assert.equal(writes,2);writeDone();await new Promise(setImmediate);loadDone();await second;
 assert.equal(status.textContent,'Zapisano konspekt');
});


for(const [name,startMarker,endMarker,ticket] of [
 ['catalogue',' async function refreshCatalogue(){',' function draftSignature()', 'catalogueTicket'],
 ['plans',' async function load(){',"\n form.addEventListener('submit'",'loadTicket']
]){
 function harness(){
  const start=source.indexOf(startMarker),end=source.indexOf(endMarker,start);
  assert.ok(start>=0&&end>start);
  const pending=[];
  const node={value:'',children:[],replaceChildren(){this.children=[];}};
  const fn=vm.runInNewContext('let '+ticket+'=0,catalogue=[];'+source.slice(start,end)+';'+(name==='catalogue'?'refreshCatalogue':'load'),{req:()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),api:'/plans',exercises:'/catalogue',chooser:node,output:node,filterPlans(){},refreshTemplateControls(){},window:{}});
  return {fn,pending};
 }
 test(name+' ignores obsolete request failure',async()=>{const h=harness();const a=h.fn(),b=h.fn();h.pending[1].resolve([]);await b;h.pending[0].reject(Error('obsolete'));await a;});
 test(name+' propagates current request failure',async()=>{const h=harness();const a=h.fn();h.pending[0].reject(Error('current'));await assert.rejects(a,/current/);});
 test(name+' ignores obsolete malformed response',async()=>{const h=harness();const a=h.fn(),b=h.fn();h.pending[1].resolve([]);await b;h.pending[0].resolve(null);await a;});
}


{
function copyFixture(draft){
 const start=source.indexOf(' function copyDraft('),end=source.indexOf(' function copySection(',start);
 assert.ok(start>=0&&end>start);
 const focus=[];
 const copy=vm.runInNewContext(source.slice(start,end)+';copyDraft',{draft,renderDraft:i=>focus.push(i)});
 return {copy,focus,draft};
}
const sample=()=>({exerciseId:'fixture',title:'Synthetic',sourceIndex:3,sets:2,repetitions:5,notes:'Fixture'});
test('copy inserts directly after original',()=>{const a=sample(),b={title:'B'},h=copyFixture([a,b]);h.copy(0);assert.deepEqual(h.draft.map(x=>x.title),['Synthetic','Synthetic','B']);});
test('copy preserves snapshot and dose',()=>{const h=copyFixture([sample()]);h.copy(0);assert.equal(h.draft[1].sourceIndex,3);assert.equal(h.draft[1].sets,2);assert.equal(h.draft[1].repetitions,5);});
test('copy edits do not mutate original',()=>{const h=copyFixture([sample()]);h.copy(0);h.draft[1].notes='Changed';assert.equal(h.draft[0].notes,'Fixture');});
test('copy focuses new exercise',()=>{const h=copyFixture([sample()]);h.copy(0);assert.deepEqual(h.focus,[1]);});
test('copy rejects invalid indexes',()=>{const h=copyFixture([sample()]);for(const i of [-1,1,0.5,NaN])h.copy(i);assert.equal(h.draft.length,1);assert.equal(h.focus.length,0);});
test('copy respects limit',()=>{const h=copyFixture(Array.from({length:99},sample));h.copy(0);assert.equal(h.draft.length,100);assert.throws(()=>h.copy(0),/Limit 100/);assert.equal(h.draft.length,100);});
}


{
const valid={id:'fixture',title:'Synthetic',items:[]};
for(const [name,value] of [['null',null],['object',{}],['null record',[null]],['missing id',[{...valid,id:undefined}]],['numeric title',[{...valid,title:42}]],['missing items',[{...valid,items:undefined}]],['null exercise',[{...valid,items:[null]}]],['invalid exercise title',[{...valid,items:[{title:42}]}]],['sparse records',Array(1)],['sparse exercises',[{...valid,items:Array(1)}]]]){
 test('invalid plan list preserves existing cards: '+name,async()=>{
  const start=source.indexOf(' async function load(){'),end=source.indexOf("\n form.addEventListener('submit'",start);
  assert.ok(start>=0&&end>start);
  let clears=0;const output={replaceChildren(){clears++;}};
  const run=vm.runInNewContext('let loadTicket=0;'+source.slice(start,end)+';load',{api:'/fixture',req:async()=>value,output,window:{}});
  await assert.rejects(run(),/Nieprawidłowa odpowiedź listy konspektów/);
  assert.equal(clears,0);
 });
}
}

{
function sectionFixture(draft){
 const start=source.indexOf(' function copySection('),end=source.indexOf(' let sectionTemplate=',start);
 const focus=[];const copy=vm.runInNewContext(source.slice(start,end)+';copySection',{draft,renderDraft:i=>focus.push(i)});
 return {draft,copy,focus};
}
const row=(title,section)=>({title,section,sourceIndex:2,sets:3});
test('section copy preserves order and contiguous boundary',()=>{const h=sectionFixture([row('A','X'),row('B','X'),row('C','Y'),row('D','X')]);h.copy(1);assert.deepEqual(h.draft.map(x=>x.title),['A','B','A','B','C','D']);assert.deepEqual(h.focus,[2]);});
test('section copies retain snapshot and independent fields',()=>{const h=sectionFixture([row('A','X')]);h.copy(0);assert.equal(h.draft[1].sourceIndex,2);h.draft[1].sets=4;assert.equal(h.draft[0].sets,3);});
test('section copy is atomic at capacity',()=>{const h=sectionFixture(Array.from({length:51},()=>row('A','X')));assert.throws(()=>h.copy(0),/Limit 100/);assert.equal(h.draft.length,51);assert.equal(h.focus.length,0);});
test('section copy permits exactly 100 items',()=>{const h=sectionFixture(Array.from({length:50},()=>row('A','X')));h.copy(0);assert.equal(h.draft.length,100);});
test('section copy ignores invalid indexes',()=>{const h=sectionFixture([row('A','X')]);for(const i of [-1,1,0.5,NaN])h.copy(i);assert.equal(h.draft.length,1);});
}


{
function discardFixture(answer=false){
 const start=source.indexOf(' function draftSignature('),end=source.indexOf(' function reset(',start);
 assert.ok(start>=0&&end>start);
 const elements={id:{value:''},title:{value:''},description:{value:''}},draft=[];
 let prompts=0;const submit={disabled:false},status={textContent:''};
 const api=vm.runInNewContext(source.slice(start,end)+';({mayDiscard,markSaved:()=>{baseline=draftSignature();}})',{form:{elements,querySelector:()=>submit},status,draft,window:{PhysioSectionTemplates:require('../js/plan-section-templates.js'),addEventListener(){}},confirm:()=>{prompts++;return answer;}});
 return {elements,draft,api,submit,status,prompts:()=>prompts};
}
test('active save blocks clean draft navigation',()=>{const h=discardFixture();h.submit.disabled=true;assert.equal(h.api.mayDiscard(),false);assert.equal(h.prompts(),0);assert.match(h.status.textContent,/Poczekaj/);});
test('active save blocks dirty draft navigation even with confirmation allowed',()=>{const h=discardFixture(true);h.elements.title.value='changed';h.submit.disabled=true;assert.equal(h.api.mayDiscard(),false);assert.equal(h.prompts(),0);});
test('navigation resumes after save unlock',()=>{const h=discardFixture();h.submit.disabled=true;assert.equal(h.api.mayDiscard(),false);h.submit.disabled=false;assert.equal(h.api.mayDiscard(),true);});
test('clean draft needs no confirmation',()=>{const h=discardFixture();assert.equal(h.api.mayDiscard(),true);assert.equal(h.prompts(),0);});
for(const key of ['id','title','description'])test('changed '+key+' requires confirmation',()=>{const h=discardFixture();h.elements[key].value='changed';assert.equal(h.api.mayDiscard(),false);assert.equal(h.prompts(),1);});
test('exercise changes require confirmation',()=>{const h=discardFixture();h.draft.push({title:'Synthetic'});assert.equal(h.api.mayDiscard(),false);});
test('accepted discard permits navigation',()=>{const h=discardFixture(true);h.elements.title.value='changed';assert.equal(h.api.mayDiscard(),true);});
test('saved baseline clears dirty state',()=>{const h=discardFixture();h.elements.title.value='changed';h.api.markSaved();assert.equal(h.api.mayDiscard(),true);assert.equal(h.prompts(),0);});
test('reverted changes need no confirmation',()=>{const h=discardFixture();h.elements.title.value='changed';h.elements.title.value='';assert.equal(h.api.mayDiscard(),true);});
}

{
function unloadFixture(){
 const start=source.indexOf(' function warnBeforeUnload('),end=source.indexOf('\n window.addEventListener',start);
 assert.ok(start>=0&&end>start);
 let signature='initial',calls=0;
 const run=vm.runInNewContext(source.slice(start,end)+';warnBeforeUnload',{baseline:'initial',draftSignature:()=>signature});
 const event={preventDefault(){calls++;}};
 return {run,event,change:v=>signature=v,calls:()=>calls};
}
test('clean draft does not block page exit',()=>{const h=unloadFixture();h.run(h.event);assert.equal(h.calls(),0);assert.equal(h.event.returnValue,undefined);});
test('dirty draft requests browser warning',()=>{const h=unloadFixture();h.change('edited');h.run(h.event);assert.equal(h.calls(),1);assert.equal(h.event.returnValue,'');});
test('reverted draft permits page exit',()=>{const h=unloadFixture();h.change('edited');h.change('initial');h.run(h.event);assert.equal(h.calls(),0);});
}

test('save completion preserves edits made during pending request',async()=>{
 const start=source.indexOf(" form.addEventListener('submit'"),end=source.indexOf("\n const file=",start);
 let submit,finish,resets=0,loads=0;
 const b={disabled:false},status={textContent:''},draft=[];
 const form={elements:{id:{value:'fixture'},title:{value:'Before'},description:{value:''}},querySelector:()=>b,addEventListener(_,fn){submit=fn;}};
 vm.runInNewContext(source.slice(start,end),{form,status,api:'/fixture',revision:1,draft,draftSignature:()=>JSON.stringify([form.elements.title.value,draft]),req:()=>new Promise(ok=>finish=ok),reset(){resets++;},async load(){loads++;}});
 const pending=submit({preventDefault(){}});form.elements.title.value='After';finish({ok:true});await pending;
 assert.equal(form.elements.title.value,'After');assert.equal(resets,0);assert.equal(loads,1);assert.equal(b.disabled,false);assert.match(status.textContent,/Zachowano nowsze zmiany/);
});

for(const [name,response,expected] of [
 ['valid creation',{id:'created',revision:1},'created'],
 ['missing identity',{revision:1},''],
 ['empty identity',{id:'',revision:1},''],
 ['invalid identity',{id:42,revision:1},''],
 ['invalid revision',{id:'created',revision:2},''],
 ['missing response',undefined,'']
]){
 test('pending creation preserves draft: '+name,async()=>{
  const start=source.indexOf(" form.addEventListener('submit'"),end=source.indexOf("\n const file=",start);
  let submit,finish,resets=0;
  const b={disabled:false},status={textContent:''},draft=[];
  const form={elements:{id:{value:''},title:{value:'Before'},description:{value:''}},querySelector:()=>b,addEventListener(_,fn){submit=fn;}};
  const ctx={form,status,api:'/fixture',revision:0,draft,draftSignature:()=>JSON.stringify([form.elements.id.value,form.elements.title.value,draft]),req:()=>new Promise(ok=>finish=ok),reset(){resets++;},async load(){}};
  vm.runInNewContext(source.slice(start,end),ctx);
  const pending=submit({preventDefault(){}});form.elements.title.value='After';finish(response);await pending;
  assert.equal(form.elements.id.value,expected);assert.equal(ctx.revision,expected?1:0);assert.equal(form.elements.title.value,'After');assert.equal(resets,0);assert.equal(b.disabled,false);
 });
}

for(const code of [409,400,403,404,500,503]){
 test('failed save preserves draft and unlocks editor: HTTP '+code,async()=>{
  const start=source.indexOf(" form.addEventListener('submit'"),end=source.indexOf("\n const file=",start);
  let submit,resets=0,loads=0;
  const b={disabled:false},status={textContent:''},draft=[{title:'Synthetic'}];
  const form={elements:{id:{value:'fixture'},title:{value:'Edited'},description:{value:''}},querySelector:()=>b,addEventListener(_,fn){submit=fn;}};
  vm.runInNewContext(source.slice(start,end),{form,status,api:'/fixture',revision:1,draft,draftSignature:()=>JSON.stringify(draft),req:async()=>{throw Object.assign(Error('HTTP '+code),{status:code});},reset(){resets++;},async load(){loads++;}});
  await submit({preventDefault(){}});
  assert.equal(form.elements.title.value,'Edited');assert.equal(draft.length,1);assert.equal(resets,0);assert.equal(loads,0);assert.equal(b.disabled,false);
  assert.match(status.textContent,new RegExp('HTTP '+code));
  if(code===409)assert.match(status.textContent,/Konflikt wersji/);else assert.doesNotMatch(status.textContent,/Konflikt wersji/);
 });
}

{
function moveFixture(){
 const start=source.indexOf(' function moveDraft('),end=source.indexOf(' function copyDraft(',start);
 assert.ok(start>=0&&end>start);
 const draft=[{title:'A'},{title:'B'},{title:'C'}],focus=[];
 const move=vm.runInNewContext(source.slice(start,end)+';moveDraft',{draft,renderDraft:(...args)=>focus.push(args)});
 return {draft,focus,move};
}
for(const [index,direction] of [[-1,1],[3,-1],[0.5,1],[NaN,1],[0,-1],[2,1],[1,0],[0,2],[1,'1']]){
 test('invalid move preserves draft: '+index+'/'+direction,()=>{const h=moveFixture();h.move(index,direction);assert.deepEqual(h.draft.map(x=>x.title),['A','B','C']);assert.equal(h.focus.length,0);});
}
test('valid move preserves exercise identity and focuses destination',()=>{const h=moveFixture(),original=h.draft[1];h.move(1,-1);assert.equal(h.draft[0],original);assert.deepEqual(h.focus,[[0,-1]]);});
}

{
function sectionMoveFixture(){
 const start=source.indexOf(' function moveSection('),end=source.indexOf(' let sectionTemplate=',start);
 assert.ok(start>=0&&end>start);
 const draft=['X','X','Y','Z','Z'].map((section,i)=>({section,title:String(i),sets:i+1})),focus=[];
 const move=vm.runInNewContext(source.slice(start,end)+';moveSection',{draft,renderDraft:i=>focus.push(i)});
 return {draft,focus,move};
}
for(const [index,direction,order,focus] of [[0,1,'20134',1],[1,1,'20134',1],[2,-1,'20134',0],[2,1,'01342',4],[4,-1,'01342',2]]){
 test('section movement '+index+'/'+direction,()=>{const h=sectionMoveFixture(),original=h.draft.slice();h.move(index,direction);assert.equal(h.draft.map(x=>x.title).join(''),order);assert.deepEqual(h.focus,[focus]);for(const x of original)assert.ok(h.draft.includes(x));});
}
for(const [index,direction] of [[0,-1],[4,1],[-1,1],[5,-1],[1,0],[1.5,1]]){
 test('invalid section movement '+index+'/'+direction,()=>{const h=sectionMoveFixture();h.move(index,direction);assert.equal(h.draft.map(x=>x.title).join(''),'01234');assert.equal(h.focus.length,0);});
}
}

{
function renameFixture(){
 const start=source.indexOf(' function renameSection('),end=source.indexOf(' let sectionTemplate=',start);
 assert.ok(start>=0&&end>start);
 const draft=['A','A','B','A'].map((section,i)=>({section,title:String(i),sets:i+1})),focus=[];
 const rename=vm.runInNewContext(source.slice(start,end)+';renameSection',{draft,renderDraft:i=>focus.push(i)});
 return {draft,focus,rename};
}
for(const [index,name,expected,focus] of [[0,'New',['New','New','B','A'],0],[1,'Nowa',['Nowa','Nowa','B','A'],0],[3,'Other',['A','A','B','Other'],3],[2,'',['A','A','','A'],2],[2,'x'.repeat(100),['A','A','x'.repeat(100),'A'],2]]){
 test('rename section at '+index+' length '+name.length,()=>{const h=renameFixture();h.rename(index,name);assert.deepEqual(h.draft.map(x=>x.section),expected);assert.deepEqual(h.draft.map(x=>x.sets),[1,2,3,4]);assert.deepEqual(h.focus,[focus]);});
}
for(const [index,name] of [[-1,'New'],[4,'New'],[0.5,'New'],[0,null],[0,42],[0,'x'.repeat(101)],[0,'A']]){
 test('invalid or unchanged section rename '+index+'/'+String(name),()=>{const h=renameFixture();h.rename(index,name);assert.deepEqual(h.draft.map(x=>x.section),['A','A','B','A']);assert.equal(h.focus.length,0);});
}
}

{
function removeSectionFixture(sections=['A','A','B','A'],answer=true){
 const start=source.indexOf(' function removeSection('),end=source.indexOf(' let sectionTemplate=',start);
 assert.ok(start>=0&&end>start);
 const draft=sections.map((section,i)=>({section,title:String(i)})),focus=[],prompts=[];
 let titleFocus=0;
 const remove=vm.runInNewContext(source.slice(start,end)+';removeSection',{draft,renderDraft:i=>focus.push(i),confirm:msg=>{prompts.push(msg);return answer;},form:{elements:{title:{focus(){titleFocus++;}}}}});
 return {draft,focus,prompts,remove,titleFocus:()=>titleFocus};
}
for(const [index,expected,focus] of [[0,'23',0],[1,'23',0],[2,'013',2],[3,'012',2]]){
 test('remove section at '+index,()=>{const h=removeSectionFixture();h.remove(index);assert.equal(h.draft.map(x=>x.title).join(''),expected);assert.deepEqual(h.focus,[focus]);assert.equal(h.prompts.length,1);assert.equal(h.titleFocus(),0);});
}
for(const index of [-1,4,0.5,NaN]){
 test('invalid section removal '+index,()=>{const h=removeSectionFixture();h.remove(index);assert.equal(h.draft.length,4);assert.equal(h.prompts.length,0);assert.equal(h.focus.length,0);});
}
test('cancel section removal preserves draft',()=>{const h=removeSectionFixture(undefined,false);h.remove(0);assert.equal(h.draft.length,4);assert.equal(h.focus.length,0);assert.match(h.prompts[0],/2 ćwiczeń/);});
test('removing final section focuses plan title',()=>{const h=removeSectionFixture(['A','A']);h.remove(1);assert.equal(h.draft.length,0);assert.deepEqual(h.focus,[-1]);assert.equal(h.titleFocus(),1);});
}

{
function clipboardFixture(answer=true){
 const start=source.indexOf(' let sectionTemplate='),end=source.indexOf(' function renderDraft(',start);
 assert.ok(start>=0&&end>start);
 const draft=['A','A','B'].map((section,i)=>({section,title:String(i),exerciseId:'e'+i,sourceIndex:i,sets:i+1,notes:'',repetitions:0,durationSeconds:0,restSeconds:0})),catalogue=draft.map(x=>({id:x.exerciseId})),focus=[],status={textContent:''};
 const nodes=new Map();
 function get(id){
  if(!nodes.has(id)){
   const node={children:[],textContent:'',disabled:false,replaceChildren(){this.children=[];this.value='';}};
   let value='';Object.defineProperty(node,'value',{get(){return value;},set(v){value=id==='physio-template-select'&&v!==''&&!node.children.some(c=>c.value===v)?'':v;}});
   nodes.set(id,node);
  }
  return nodes.get(id);
 }
 const api=vm.runInNewContext(source.slice(start,end)+';({captureSection,pasteSection,clearSectionClipboard,previewSectionClipboard,saveNamedTemplate,restoreNamedTemplate,deleteNamedTemplate,renameNamedTemplate,refreshTemplateControls,list:()=>templates.list()})',{
  draft,catalogue,status,confirm:()=>answer,renderDraft:i=>focus.push(i),
  window:{PhysioSectionTemplates:require('../js/plan-section-templates.js')},
  document:{getElementById:get},el(parent,tag,text){const node={textContent:text,value:''};parent.children.push(node);return node;}
 });
 const name=get('physio-template-name'),select=get('physio-template-select');
 api.refreshTemplateControls();
 return {draft,catalogue,focus,status,...api,
  saveNamedTemplate(value){name.value=value;const before=api.list().length;api.saveNamedTemplate();return api.list().length===before+1;},
  restoreNamedTemplate(value){select.value=value;const selected=select.value;api.restoreNamedTemplate();return !!selected;},
  deleteNamedTemplate(value){select.value=value;const before=api.list().length;api.deleteNamedTemplate();api.refreshTemplateControls();return api.list().length===before-1;},
  renameNamedTemplate(oldName,newName){select.value=oldName;const selected=select.value;name.value=newName;api.renameNamedTemplate();return !!selected&&api.list().some(r=>r.name===String(newName).trim());}
 };
}

test('empty section clipboard is inert',()=>{const h=clipboardFixture();h.pasteSection();assert.equal(h.draft.length,3);assert.equal(h.focus.length,0);});
test('clipboard captures contiguous section',()=>{const h=clipboardFixture();h.captureSection(1);h.pasteSection();assert.equal(h.draft.map(x=>x.title).join(''),'01201');assert.deepEqual(h.focus,[3]);});
test('clipboard removes old snapshot indices',()=>{const h=clipboardFixture();h.captureSection(0);h.pasteSection();assert.equal('sourceIndex' in h.draft[3],false);assert.equal(h.draft[0].sourceIndex,0);});
test('clipboard snapshot is independent of later edits',()=>{const h=clipboardFixture();h.captureSection(0);h.draft[0].sets=99;h.pasteSection();assert.equal(h.draft[3].sets,1);});
test('repeated paste creates independent copies',()=>{const h=clipboardFixture();h.captureSection(0);h.pasteSection();h.draft[3].sets=99;h.pasteSection();assert.equal(h.draft[5].sets,1);});
test('clipboard survives clearing the draft',()=>{const h=clipboardFixture();h.captureSection(0);h.draft.splice(0);h.pasteSection();assert.equal(h.draft.length,2);});
test('missing catalogue exercise prevents atomic paste',()=>{const h=clipboardFixture();h.captureSection(0);h.catalogue.pop();h.catalogue.pop();assert.throws(()=>h.pasteSection(),/katalogu/);assert.equal(h.draft.length,3);});
test('clipboard capacity rejects whole section',()=>{const h=clipboardFixture();h.captureSection(0);while(h.draft.length<99)h.draft.push({});assert.throws(()=>h.pasteSection(),/Limit/);assert.equal(h.draft.length,99);});
test('clipboard accepts exact capacity',()=>{const h=clipboardFixture();h.captureSection(0);while(h.draft.length<98)h.draft.push({});h.pasteSection();assert.equal(h.draft.length,100);});
test('invalid capture leaves previous clipboard intact',()=>{const h=clipboardFixture();h.captureSection(0);h.captureSection(-1);h.pasteSection();assert.equal(h.draft.length,5);});

test('clipboard clearing is safe even when empty',()=>{const h=clipboardFixture();h.clearSectionClipboard();h.pasteSection();assert.equal(h.draft.length,3);});
test('clipboard clearing prevents further paste',()=>{const h=clipboardFixture();h.captureSection(0);h.clearSectionClipboard();h.pasteSection();assert.equal(h.draft.length,3);assert.equal(h.focus.length,0);});
test('clipboard clearing leaves already pasted items intact',()=>{const h=clipboardFixture();h.captureSection(0);h.pasteSection();h.clearSectionClipboard();assert.equal(h.draft.length,5);});
test('clipboard can be reused after clearing',()=>{const h=clipboardFixture();h.captureSection(0);h.clearSectionClipboard();h.captureSection(2);h.pasteSection();assert.equal(h.draft.map(x=>x.title).join(''),'0122');});
test('clipboard clear reports status',()=>{const h=clipboardFixture();h.clearSectionClipboard();assert.match(h.status.textContent,/Wyczyszczono/);});


test('preview empty clipboard',()=>{const h=clipboardFixture();h.previewSectionClipboard();assert.match(h.status.textContent,/pusty/);});
test('preview counts captured exercises',()=>{const h=clipboardFixture();h.captureSection(0);h.previewSectionClipboard();assert.match(h.status.textContent,/2 ćwiczeń/);});
test('preview lists titles in order',()=>{const h=clipboardFixture();h.captureSection(0);h.previewSectionClipboard();assert.match(h.status.textContent,/0, 1$/);});
test('preview counts missing catalogue entries',()=>{const h=clipboardFixture();h.captureSection(0);h.catalogue.splice(0,1);h.previewSectionClipboard();assert.match(h.status.textContent,/niedostępne: 1/);});
test('preview reports no missing entries',()=>{const h=clipboardFixture();h.captureSection(0);h.previewSectionClipboard();assert.match(h.status.textContent,/niedostępne: 0/);});
test('preview preserves draft and focus',()=>{const h=clipboardFixture();h.captureSection(0);const before=JSON.stringify(h.draft);h.previewSectionClipboard();assert.equal(JSON.stringify(h.draft),before);assert.equal(h.focus.length,0);});
test('preview after clear is empty',()=>{const h=clipboardFixture();h.captureSection(0);h.clearSectionClipboard();h.previewSectionClipboard();assert.match(h.status.textContent,/pusty/);});

test('cannot save empty template',()=>{const h=clipboardFixture();assert.throws(()=>h.saveNamedTemplate('A'));});
for(const name of ['', '   ', null, 42, 'x'.repeat(101)]){
 test('reject invalid template name '+String(name),()=>{const h=clipboardFixture();h.captureSection(0);assert.throws(()=>h.saveNamedTemplate(name));});
}
test('named template survives clipboard clearing',()=>{const h=clipboardFixture();h.captureSection(0);assert.equal(h.saveNamedTemplate(' A '),true);h.clearSectionClipboard();assert.equal(h.restoreNamedTemplate('A'),true);h.pasteSection();assert.equal(h.draft.length,5);});
test('duplicate template names rejected',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');assert.throws(()=>h.saveNamedTemplate('A'),/istnieje/);});
test('unknown template does not replace clipboard',()=>{const h=clipboardFixture();h.captureSection(0);assert.equal(h.restoreNamedTemplate('unknown'),false);h.pasteSection();assert.equal(h.draft.length,5);});
test('named template capacity is bounded',()=>{const h=clipboardFixture();h.captureSection(0);for(let i=0;i<20;i++)assert.equal(h.saveNamedTemplate('T'+i),true);assert.throws(()=>h.saveNamedTemplate('overflow'),/Limit/);});
test('named templates preserve separate snapshots',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');h.captureSection(2);h.saveNamedTemplate('B');h.restoreNamedTemplate('A');h.pasteSection();h.restoreNamedTemplate('B');h.pasteSection();assert.equal(h.draft.map(x=>x.title).join(''),'012012');});

test('delete named template after confirmation',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');assert.equal(h.deleteNamedTemplate('A'),true);assert.equal(h.restoreNamedTemplate('A'),false);});
test('cancel template deletion',()=>{const h=clipboardFixture(false);h.captureSection(0);h.saveNamedTemplate('A');assert.equal(h.deleteNamedTemplate('A'),false);assert.equal(h.restoreNamedTemplate('A'),true);});
test('delete missing template is inert',()=>{const h=clipboardFixture();assert.equal(h.deleteNamedTemplate('missing'),false);});
test('rename template preserves snapshot',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');assert.equal(h.renameNamedTemplate('A',' B '),true);assert.equal(h.restoreNamedTemplate('A'),false);assert.equal(h.restoreNamedTemplate('B'),true);h.pasteSection();assert.equal(h.draft.length,5);});
for(const name of ['', ' ', null, 42, 'x'.repeat(101)]){
 test('reject invalid rename '+String(name),()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');assert.throws(()=>h.renameNamedTemplate('A',name));assert.equal(h.restoreNamedTemplate('A'),true);});
}
test('unchanged name preserves the single template',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');assert.equal(h.renameNamedTemplate('A','A'),true);assert.equal(h.list().length,1);assert.equal(h.restoreNamedTemplate('A'),true);});
test('rename rejects collision',()=>{const h=clipboardFixture();h.captureSection(0);h.saveNamedTemplate('A');h.saveNamedTemplate('B');assert.throws(()=>h.renameNamedTemplate('A','B'),/istnieje/);assert.equal(h.restoreNamedTemplate('A'),true);});
test('rename missing template is inert',()=>{const h=clipboardFixture();assert.equal(h.renameNamedTemplate('missing','B'),false);});
}

