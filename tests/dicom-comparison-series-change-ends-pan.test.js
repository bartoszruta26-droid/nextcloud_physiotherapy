/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {test}=require('node:test');
const vm=require('node:vm');

const source=readFileSync(join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
const start=source.indexOf("   surface.addEventListener('pointerdown'");
const end=source.indexOf("   surface.addEventListener('auxclick'",start);
const change=source.indexOf("   select.addEventListener('change'",end);
const after=source.indexOf("   slider.addEventListener('input'",change);
assert.ok(start>=0&&end>start&&change>end&&after>change);

function fixture(){
 const selected=[],released=[];
 function makePanel(i){
  const handlers=new Map(),captured=new Set();
  const surface={
   addEventListener:(name,fn)=>handlers.set(name,fn),focus(){},
   setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),
   releasePointerCapture(id){assert.ok(captured.delete(id));released.push([i,id]);},
  };
  const select={value:'1',addEventListener:(name,fn)=>handlers.set(name,fn)};
  const p={displayed:{},drag:null,settings:{x:0,y:0}};
  vm.runInNewContext(source.slice(start,end)+'\n'+source.slice(change,after),{
   surface,select,p,i,referenceDrag:null,activate(){},fit(){},moveReferenceDrag:()=>false,
   selectSeries(_,value){selected.push([i,value]);p.displayed=value?{}:null;p.settings={x:0,y:0};},
  });
  return {p,captured,select,emit(name,id,x=0,y=0){
   const event={button:1,pointerId:id,clientX:x,clientY:y,preventDefault(){}};
   handlers.get(name)(event);
  }};
 }
 return {left:makePanel(0),right:makePanel(1),selected,released};
}
test('changing series ends only the current panel drag and leaves the new series stationary',()=>{
 const f=fixture();
 f.left.emit('pointerdown',7);
 f.right.emit('pointerdown',9);
 f.left.emit('pointermove',7,5,6);
 f.left.emit('change');
 assert.equal(f.left.p.drag===null,true,'old drag is no longer owned');
 assert.deepEqual(f.released,[[0,7]]);
 assert.deepEqual(f.selected,[[0,'1']]);
 f.left.emit('pointermove',7,50,60);
 assert.deepEqual(f.left.p.settings,{x:0,y:0});
 f.right.emit('pointermove',9,8,4);
 assert.deepEqual(f.right.p.settings,{x:8,y:4});
 f.left.emit('pointerdown',11,30,30);
 f.left.emit('lostpointercapture',7);
 f.left.emit('pointermove',11,33,34);
 assert.deepEqual(f.left.p.settings,{x:3,y:4});
 assert.deepEqual([...f.right.captured],[9]);
});
test('clearing a selection works when its previous capture already ended',()=>{
 const f=fixture();
 f.left.emit('pointerdown',7);
 f.left.captured.delete(7);
 f.left.select.value='';
 f.left.emit('change');
 assert.equal(f.left.p.drag===null,true);
 assert.deepEqual(f.released,[]);
 assert.deepEqual(f.selected,[[0,'']]);
});
