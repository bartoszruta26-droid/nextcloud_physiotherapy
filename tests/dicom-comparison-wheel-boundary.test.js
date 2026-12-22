/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioDicomMultiState=require('../apps/nextcloud_dicomplus/js/multiview-state.js');
const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
function slice(start,end){
 const first=source.indexOf(start),last=source.indexOf(end,first);
 assert.ok(first>=0&&last>first);
 return source.slice(first,last);
}
function fixture(index){
 const p={group:{items:[{}, {}, {}]},index,lastWheel:-Infinity};
 const queued=[];
 let handler,time;
 const context={PhysioDicomMultiState,performance:{now:()=>time},enqueue:panel=>queued.push(panel.index)};
 const wire=vm.runInNewContext('const active=0;'+slice('  function navigate(', '  function jumpFrom(')+
  '(surface,i,p)=>{'+slice("   surface.addEventListener('wheel'", "   surface.addEventListener('keydown'")+'}',context);
 wire({addEventListener(name,fn){assert.equal(name,'wheel');handler=fn;}},0,p);
 return {p,queued,scroll(deltaY,at){
  time=at;let prevented=false;
  handler({deltaY,deltaX:0,preventDefault(){prevented=true;}});
  return prevented;
 }};
}
test('outward wheel at the first and last frame leaves page scroll and the inward step available',()=>{
 for(const [index,outward,wanted] of [[0,-3,1],[2,3,1]]){
  const f=fixture(index);
  assert.equal(f.scroll(outward,1000),false);
  assert.equal(f.p.lastWheel,-Infinity);
  assert.deepEqual(f.queued,[]);
  assert.equal(f.scroll(-outward,1001),true);
  assert.deepEqual(f.queued,[wanted]);
 }
});
test('reaching the end within a wheel burst releases page scrolling without moving the index',()=>{
 const f=fixture(1);
 assert.equal(f.scroll(3,2000),true);
 assert.equal(f.scroll(3,2001),false);
 assert.equal(f.p.lastWheel,2000);
 assert.equal(f.p.index,2);
 assert.deepEqual(f.queued,[2]);
});
