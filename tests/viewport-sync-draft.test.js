const test=require('node:test');
const assert=require('node:assert/strict');
const w=require('../apps/nextcloud_dicomplus/js/viewport-workspace-draft.js');
test('sync only matching ordered series and counts',()=>{
 let s=w.create(4);
 s=w.assign(s,0,'a',10);s=w.assign(s,1,'a',10);s=w.assign(s,2,'b',10);s=w.assign(s,3,'a',9);
 const next=w.syncScroll(s,5);
 assert.deepEqual(next.views.map(v=>v.slice),[5,5,0,0]);
 assert.deepEqual(s.views.map(v=>v.slice),[0,0,0,0]);
 assert.throws(()=>w.syncScroll(s,10),RangeError);
});
