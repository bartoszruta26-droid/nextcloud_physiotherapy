/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioDicomStack=require('../apps/nextcloud_dicomplus/js/stack-navigation.js');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const start=src.indexOf(' function navigation(){');
const nav=src.slice(start,src.indexOf(' function layout(){',start));
assert.ok(nav.includes('PhysioDicomStack.state'));

function fixture(){
 const controls=new Map(),body={},document={activeElement:body},moves=[];
 function get(id){
  if(!controls.has(id)){
   let disabled=false;
   const node={
    get disabled(){return disabled;},
    set disabled(value){
     disabled=value;
     if(value&&document.activeElement===node)document.activeElement=body;
    },
    focus(opts){moves.push([id,opts?.preventScroll]);document.activeElement=node;},
   };
   controls.set(id,node);
  }
  return controls.get(id);
 }
 let cine=0;
 const ctx={document,get,viewport:get('viewport'),slider:get('slice'),sliceLabel:get('slice-label'),
  PhysioDicomStack,cineControls(){cine++;}};
 const run=vm.runInNewContext(nav+'\nnavigation;',ctx);
 return {get,moves,document,calls:()=>cine,update(index,count){ctx.index=index;ctx.files=Array(count);run();}};
}

for(const [control,end,count] of [['first',0,3],['prev',0,3],['last',2,3],['next',2,3],['slice',0,1]]){
 test(`focus leaves newly disabled ${control} for the viewport`,()=>{
  const f=fixture();
  f.update(1,3);
  assert.equal(f.get(control).disabled,false);
  f.get(control).focus();
  f.moves.length=0;
  f.update(end,count);
  assert.equal(f.get(control).disabled,true);
  assert.equal(f.get('slice-label').textContent,`${end+1} / ${count}`);
  assert.equal(f.document.activeElement,f.get('viewport'));
  assert.deepEqual(f.moves,[['viewport',true]]);
  assert.equal(f.calls(),2);
 });
}
test('interior navigation and unrelated focused controls do not move focus',()=>{
 const f=fixture();
 f.update(1,4);
 for(const id of ['next','cine-stop']){
  f.get(id).focus();
  f.moves.length=0;
  f.update(2,4);
  assert.equal(f.document.activeElement,f.get(id));
  assert.deepEqual(f.moves,[]);
 }
});
