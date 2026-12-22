/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');
const {Cine}=require('../apps/nextcloud_dicomplus/js/cine-core.js');
const transform=require('../apps/nextcloud_dicomplus/js/view-transform.js');
const source=fs.readFileSync(require.resolve('../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');

test('resizing a single preview does not restart or interrupt its active CINE',async()=>{
 const jobs=[],canceled=[],states=[];
 let ticks=0,resize;
 const cine=new Cine({
  schedule(callback){return jobs.push(callback)-1;},
  cancel(id){canceled.push(id);},
  step(){ticks++;return true;},
  onState(active){states.push(active);},
 });
 const start=source.indexOf(' function layout(){');
 const end=source.indexOf(' function draw(){',start);
 const handler=source.split('\n').find(line=>line.includes("window.addEventListener('resize'"));
 assert.ok(start>=0&&end>start&&handler);
 const viewport={clientWidth:320,clientHeight:250,scrollLeft:17,scrollTop:21};
 const stage={style:{}},canvas={style:{}},controls=new Map();
 const scope=vm.createContext({
  viewport,stage,canvas,cine,navigation(){},
  image:{cols:100,rows:200},rotation:90,scale:2,flipX:true,flipY:false,
  PhysioDicomTransform:transform,
  document:{},
  get(id){
   if(!controls.has(id))controls.set(id,{setAttribute(key,value){this[key]=value;}});
   return controls.get(id);
  },
  window:{addEventListener(name,fn){assert.equal(name,'resize');resize=fn;}},
 });
 vm.runInContext(source.slice(start,end)+'\n'+handler,scope);
 assert.equal(cine.start(5),true);
 resize();
 assert.deepEqual(stage.style,{width:'400px',height:'250px'});
 assert.equal(canvas.style.transform,transform.css(90,2,true,false));
 assert.equal(controls.get('zoom-label').textContent,'200%');
 assert.equal(controls.get('flip-x')['aria-pressed'],'true');

 viewport.clientHeight=290;
 resize();
 assert.equal(stage.style.height,'290px');
 assert.equal(canvas.style.transform,transform.css(90,2,true,false));
 assert.equal(viewport.scrollLeft,17);
 assert.equal(viewport.scrollTop,21);
 assert.equal(cine.active,true);
 assert.equal(jobs.length,1);
 assert.deepEqual(canceled,[]);
 assert.deepEqual(states,[true]);
 await jobs[0]();
 assert.equal(ticks,1);
 assert.equal(jobs.length,2);
});
