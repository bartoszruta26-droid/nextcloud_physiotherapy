/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const clearStart=src.indexOf(' function clearImage(){');
const clearEnd=src.indexOf('\n async function open()',clearStart);
const start=src.indexOf(" viewport.addEventListener('pointerdown'");
const end=src.indexOf(" viewport.addEventListener('wheel'",start);
assert.ok(clearStart>=0&&clearEnd>clearStart&&start>=0&&end>start);

test('clearing the single preview releases the old gesture before a replacement image',()=>{
 const handlers={}, capture=new Set(), released=[];
 const viewport={scrollLeft:10,scrollTop:20,
   addEventListener(name,fn){handlers[name]=fn;},
   setPointerCapture(id){capture.add(id);},
   hasPointerCapture(id){return capture.has(id);},
   releasePointerCapture(id){assert.ok(capture.delete(id));released.push(id);}
 };
 const control=()=>({style:{}});
 let stops=0;
 const api=vm.runInNewContext(`
   let image={fictional:true},drag=null;
   ${src.slice(clearStart,clearEnd)}
   ${src.slice(start,end)}
   ({clearImage, replace(){image={fictional:true};}})
 `,{viewport,cine:{stop(){stops++;}},updateNegativeControl(){},windowOptions(){},
     zoom:{},get:()=>({setAttribute(){}}),canvas:control(),meta:control(),center:control(),width:control(),stage:control()});
 const emit=(key,pointerId,clientX,clientY)=>handlers[key]({pointerId,clientX,clientY,button:0});
 emit('pointerdown',1,40,60);
 assert.deepEqual([...capture],[1]);
 api.clearImage();
 assert.deepEqual(released,[1]);
 assert.equal(capture.size,0);
 api.clearImage();
 assert.deepEqual(released,[1]);
 api.replace();
 emit('pointermove',1,10,10);
 assert.deepEqual([viewport.scrollLeft,viewport.scrollTop],[10,20]);
 emit('pointerdown',2,45,65);
 emit('lostpointercapture',1,0,0);
 emit('pointermove',2,40,60);
 assert.deepEqual([viewport.scrollLeft,viewport.scrollTop,stops],[15,25,2]);
 assert.deepEqual([...capture],[2]);
});

test('clearing a transformed preview resets its zoom and mirror controls',()=>{
 const make=(key,value)=>({[key]:value,setAttribute(name,next){this[name]=next;}});
 const zoom=make('value','2.5');
 const controls={'zoom-label':make('textContent','250%'),
   'flip-x':make('aria-pressed','true'),'flip-y':make('aria-pressed','true')};
 const control=()=>({style:{}});
 const testCtx={zoom,get:id=>controls[id],canvas:control(),meta:control(),center:control(),width:control(),stage:control(),
   image:{fictional:true},drag:null,updateNegativeControl(){},windowOptions(){}};
 const clear=vm.runInNewContext(src.slice(clearStart,clearEnd)+';clearImage',testCtx);
 clear();
 assert.equal(testCtx.image,null);
 assert.equal(zoom.value,'1');
 assert.equal(controls['zoom-label'].textContent,'100%');
 assert.equal(controls['flip-x']['aria-pressed'],'false');
 assert.equal(controls['flip-y']['aria-pressed'],'false');
 clear();
 assert.equal(controls['zoom-label'].textContent,'100%');
});
