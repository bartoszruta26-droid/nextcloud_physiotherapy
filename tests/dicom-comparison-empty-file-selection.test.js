/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
const start=source.indexOf('  async function indexFiles(){');
const end=source.indexOf('\n  let gpuRenderer=',start);
assert.ok(start>=0&&end>start);

function fixture(){
 const input={files:[]},summary={textContent:'stary stan'},calls=[];
 const scope={
  indexToken:0,files:[],groups:[],entries:new Map(),input,summary,panels:[],
  reset(){scope.indexToken++;summary.textContent='';calls.push('reset');},
  activate(i){calls.push('activate:'+i);},
  dicomParser:{parseDicom(){assert.fail('there is no real parser in this test');}},
  PhysioDicomSeries:{group(found){calls.push('group:'+found.length);return {groups:[],duplicates:0};}},
 };
 const run=vm.runInNewContext(source.slice(start,end)+'\nindexFiles',scope);
 return {input,summary,calls,run};
}

test('empty comparison inputs are explicit and never index or activate a file',async()=>{
 const app=fixture();
 await app.run();
 assert.equal(app.summary.textContent,'Nie wybrano plików do porównania.');
 assert.deepEqual(app.calls,['reset']);
});

test('a late read cannot overwrite the empty selection status',async()=>{
 const app=fixture();
 let complete;
 const pending=new Promise(resolve=>{complete=resolve;});
 app.input.files=[{size:10,arrayBuffer:()=>pending}];
 const previous=app.run();
 app.input.files=[];
 await app.run();
 complete(new ArrayBuffer(10));
 await previous;
 assert.equal(app.summary.textContent,'Nie wybrano plików do porównania.');
 assert.deepEqual(app.calls,['reset','reset']);
});

test('an attempted input with a rejected file is not presented as an empty selection',async()=>{
 const app=fixture();
 app.input.files=[{size:10,arrayBuffer:async()=>new ArrayBuffer(10)}];
 await app.run();
 assert.equal(app.summary.textContent,'Serie: 0; odrzucone: 1; duplikaty UID: 0');
 assert.deepEqual(app.calls,['reset','group:0','activate:0']);
});
