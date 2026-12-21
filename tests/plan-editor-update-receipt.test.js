/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
const start=src.indexOf(" form.addEventListener('submit'");
const end=src.indexOf('\n const file=',start);
assert.ok(start>=0&&end>start);
function fixture(){
 const status={},button={disabled:false},calls=[],pending=[];
 const elements={id:{value:'synthetic'},title:{value:'Pierwszy szkic'},description:{value:''}};
 const context={
  form:{elements,querySelector:()=>button,addEventListener(_,fn){context.submit=fn;}},
  status,api:'/offline',revision:7,draft:[{title:'Test'}],
  draftSignature:()=>JSON.stringify([elements.id.value,elements.title.value,elements.description.value,context.draft]),
  req:(url,method,body)=>{calls.push({url,method,body:JSON.parse(JSON.stringify(body))});return new Promise(resolve=>pending.push(resolve));},
  reset(){assert.fail('Nowszy szkic nie może zostać wyczyszczony');},async load(){}
 };
 vm.runInNewContext(src.slice(start,end),context);
 return {elements,status,button,calls,pending,context,submit:()=>context.submit({preventDefault(){}})};
}
test('subsequent PUT sends the confirmed revision and retains newer edits',async()=>{
 const h=fixture();
 const a=h.submit();
 h.elements.title.value='Nowszy szkic';
 h.pending.shift()({ok:true,revision:8});
 await a;
 assert.match(h.status.textContent,/Zachowano nowsze zmiany/);
 assert.equal(h.button.disabled,false);
 const b=h.submit();
 h.elements.description.value='Kolejna edycja';
 h.pending.shift()({ok:true,revision:9});
 await b;
 assert.deepEqual(h.calls.map(x=>[x.url,x.method,x.body.revision,x.body.plan.title]),[
  ['/offline/synthetic','PUT',7,'Pierwszy szkic'],
  ['/offline/synthetic','PUT',8,'Nowszy szkic']
 ]);
 assert.equal(h.context.revision,9);
 assert.equal(h.elements.description.value,'Kolejna edycja');
});
for(const [name,receipt] of [
 ['missing confirmation',{revision:8}],
 ['unconfirmed',{ok:false,revision:8}],
 ['unrelated revision jump',{ok:true,revision:9}],
 ['non-numeric revision',{ok:true,revision:'8'}]
]){
 test('keeps the previous revision with '+name,async()=>{
  const h=fixture(),a=h.submit();
  h.elements.title.value='Nowszy szkic';
  h.pending.shift()(receipt);
  await a;
  assert.equal(h.context.revision,7);
  assert.equal(h.elements.title.value,'Nowszy szkic');
 });
}
test('a late receipt cannot change another editor identity',async()=>{
 const h=fixture(),a=h.submit();
 h.elements.id.value='other-synthetic';
 h.pending.shift()({ok:true,revision:8});
 await a;
 assert.equal(h.context.revision,7);
 assert.equal(h.elements.id.value,'other-synthetic');
});
