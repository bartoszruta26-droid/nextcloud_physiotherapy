/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const start=src.indexOf(' function selectGroup(){');
const end=src.indexOf('\n async function indexFiles()',start);
const wheelStart=src.indexOf(" viewport.addEventListener('wheel'");
const wheelEnd=src.indexOf('\n navigation();',wheelStart);
assert.ok(start>=0&&end>start&&wheelStart>=0&&wheelEnd>wheelStart);

test('the first wheel action in a new series is independent of the old rate limit',()=>{
 let handler,now=100,prevented=0;
 const calls=[];
 const selector={value:'0'};
 const state=vm.runInNewContext(`
   let files=[],index=0,drag=null,lastWheel=-Infinity;
   const groups=[{items:[0,1]},{items:[2,3]}],allFiles=['a0','a1','b0','b1'];
   const open=()=>record('open',files[index]);
   const go=direction=>record(direction,files[index]);
   ${src.slice(start,end)}
   ${src.slice(wheelStart,wheelEnd)}
   ({selectGroup})
 `,{selector,cine:{stop(){}},get:()=>({}),performance:{now:()=>now},
     record:(...args)=>calls.push(args),viewport:{addEventListener(key,fn,opts){
      assert.equal(key,'wheel');assert.equal(opts.passive,false);handler=fn;
     }}});
 const wheel=()=>handler({deltaY:10,deltaX:0,preventDefault(){prevented++;}});
 state.selectGroup();
 wheel();
 now=150;wheel();
 assert.deepEqual(calls,[['open','a0'],['next','a0']]);

 selector.value='1';
 state.selectGroup();
 wheel();
 assert.deepEqual(calls,[['open','a0'],['next','a0'],['open','b0'],['next','b0']]);
 now=269;wheel();
 assert.equal(calls.length,4);
 now=270;wheel();
 assert.deepEqual(calls.at(-1),['next','b0']);
 assert.equal(calls.length,5);
 assert.equal(prevented,5);
});
