/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const start=source.indexOf(" viewport.addEventListener('pointerdown'");
const end=source.indexOf(" viewport.addEventListener('wheel'",start);
assert.ok(start>=0&&end>start,'single-view pan handlers');

test('an already handled pointerdown neither captures a pointer nor stops CINE',()=>{
 const handlers=new Map(),captured=[];
 let stops=0;
 const viewport={scrollLeft:10,scrollTop:20,
  addEventListener(type,fn){handlers.set(type,fn);},setPointerCapture(id){captured.push(id);}
 };
 vm.runInNewContext('let image={},drag=null;\n'+source.slice(start,end),
  {viewport,cine:{stop(){stops++;}}});
 const send=(type,id,x=3,y=4,more={})=>handlers.get(type)({
   pointerId:id,button:0,clientX:x,clientY:y,...more
 });
 send('pointerdown',7,3,4,{defaultPrevented:true});
 send('pointermove',7,9,10);
 assert.deepEqual(captured,[]);
 assert.equal(stops,0);
 assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[10,20]);

 send('pointerdown',8);
 send('pointermove',8,6,9);
 assert.deepEqual(captured,[8]);
 assert.equal(stops,1);
 assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[7,15]);
 send('pointercancel',8);
 send('pointermove',8,20,20);
 assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[7,15]);
});
