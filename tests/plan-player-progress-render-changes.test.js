/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioPlanPlayer=require('../js/plan-player-core.js');

test('only a distinct visible progress value updates the player DOM',()=>{
 const nodes=new Map();
 let now=0,tick,focused;
 function create(){
  let text='',max=1,value=0;
  return {writes:{text:0,max:0,value:0},checked:false,hidden:false,children:[],
   get textContent(){return text;},set textContent(v){this.writes.text++;text=v;},
   get max(){return max;},set max(v){this.writes.max++;max=v;},
   get value(){return value;},set value(v){this.writes.value++;value=v;},
   focus(){focused=this;},contains(){return false;},replaceChildren(){this.children=[];},
   appendChild(node){this.children.push(node);},addEventListener(key,fn){this[key]=fn;}
  };
 }
 const lookup=id=>{if(!nodes.has(id))nodes.set(id,create());return nodes.get(id);};
 const document={hidden:false,getElementById:lookup,createElement:create,addEventListener(){},
  get activeElement(){return focused;}};
 const window={addEventListener(){}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8'),{
  document,window,PhysioPlanPlayer,performance:{now:()=>now},
  setInterval(cb){tick=cb;return 0;},clearInterval(){tick=null;}
 });
 window.PhysioPlayerUI.open({items:[
  {title:'Fikcyjny krok',durationSeconds:3},{title:'Ręczny krok próbny',durationSeconds:0}
 ]});
 const progress=lookup('physio-player-progress'),remaining=lookup('physio-player-remaining');
 assert.deepEqual([progress.max,progress.value],[2,0]);
 const before=[{...progress.writes},remaining.writes.text];
 lookup('physio-player-start').click();
 for(const ms of [200,400,600,800]){now=ms;tick();}
 assert.deepEqual([{...progress.writes},remaining.writes.text],before);
 now=1000;tick();
 assert.match(remaining.textContent,/0 min 2 s; kroki bez czasu: 1/);
 assert.equal(remaining.writes.text,before[1]+1);
 assert.deepEqual(progress.writes,before[0]);
 lookup('physio-player-next').click();
 assert.deepEqual([progress.max,progress.value],[2,1]);
 assert.equal(progress.writes.value,before[0].value+1);
 assert.match(remaining.textContent,/0 min 0 s; kroki bez czasu: 1/);
});
