/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const core=require('../js/plan-player-core.js');
const script=fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8');

test('an invalid replacement leaves the current timer and opener intact',()=>{
 const nodes=new Map(),timers=new Map();
 let now=0,nextTimer=0;
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,isConnected:true,checked:false,textContent:'',hidden:true,
   addEventListener(type,fn){this[type]=fn;},focus(){doc.activeElement=this;},
   contains(other){return other===this||other?.id.startsWith('physio-player-');}});
  return nodes.get(id);
 }};
 const window={addEventListener(){}};
 vm.runInNewContext(script,{document:doc,window,PhysioPlanPlayer:core,performance:{now:()=>now},
  setInterval(fn){const id=++nextTimer;timers.set(id,fn);return id;},
  clearInterval(id){timers.delete(id);}});
 const get=id=>doc.getElementById('physio-player-'+id);
 const opener=doc.getElementById('synthetic-opener');
 opener.focus();
 window.PhysioPlayerUI.open({items:[{title:'Synthetic original',durationSeconds:5}]});
 get('start').click();
 const [id]=timers.keys();
 assert.ok(id);
 assert.throws(()=>window.PhysioPlayerUI.open({items:[]}),/konspekt/i);
 assert.deepEqual([...timers.keys()],[id]);
 assert.equal(get('title').textContent,'Synthetic original');
 now=1_500;
 timers.get(id)();
 assert.equal(get('clock').textContent,'0:04');
 get('close').click();
 assert.equal(doc.activeElement,opener);
 assert.equal(timers.size,0);
});
