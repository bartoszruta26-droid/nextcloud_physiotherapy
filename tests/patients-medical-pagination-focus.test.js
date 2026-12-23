/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=src.indexOf(' async function loadMedical('),end=src.indexOf(' function renderMedical(',start);
assert.ok(start>=0&&end>start);

function fixture(){
 const body={}, editor={}, requests=[], calls=[];
 const document={body,activeElement:body};
 function control(name,disabled=false){
  return {
   get disabled(){return disabled;},
   set disabled(value){disabled=value;if(value&&document.activeElement===this)document.activeElement=body;},
   focus(options){document.activeElement=this;calls.push([name,options?.preventScroll]);},
  };
 }
 const mp=control('previous',true),mn=control('next'),medicalFilter=control('filter');
 const context={mp,mn,medicalFilter,document,ms:{},medicalPatient:{id:'fixture-chart'},
  medicalOffset:0,medicalRows:Array.from({length:50},()=>({})),medicalTicket:0,renderMedical(){},
  req:async url=>new Promise((resolve,reject)=>requests.push({url,resolve,reject}))};
 const load=vm.runInNewContext(src.slice(start,end)+'\nloadMedical;',context);
 return {load,context,mp,mn,document,editor,requests,calls};
}

test('when the last page disables Next, lost focus moves to Previous without scrolling',async()=>{
 const f=fixture();
 f.document.activeElement=f.mn;
 const pending=f.load(50);
 assert.equal(f.document.activeElement,f.document.body);
 assert.match(f.requests[0].url,/offset=50$/);
 f.requests[0].resolve([{}]);await pending;
 assert.equal(f.document.activeElement,f.mp);
 assert.deepEqual(f.calls,[['previous',true]]);
});

test('failed page restores focus to the same usable control for a retry',async()=>{
 const f=fixture();
 f.document.activeElement=f.mn;
 const pending=f.load(50);
 f.requests[0].reject(new Error('synthetic read failure'));
 await assert.rejects(pending,/synthetic read failure/);
 assert.equal(f.context.medicalOffset,0);
 assert.equal(f.document.activeElement,f.mn);
 assert.deepEqual(f.calls,[['next',true]]);
});

test('opening another chart or moving focus while awaiting data does not move it back',async()=>{
 for(const stale of [false,true]){
  const f=fixture();
  f.document.activeElement=f.mn;
  const pending=f.load(50);
  if(stale)f.context.medicalPatient={id:'fixture-other'};else f.document.activeElement=f.editor;
  f.requests[0].resolve([{}]);await pending;
  assert.equal(f.document.activeElement,stale?f.document.body:f.editor);
  assert.deepEqual(f.calls,[]);
 }
});
