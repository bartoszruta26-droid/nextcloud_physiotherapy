const {test}=require('node:test');
const assert=require('node:assert/strict');
const {cycles,bilateralPhases,bilateralSummary}=require('../apps/nextcloud_patients/js/motion-review.js');
const run=(a,b)=>bilateralPhases(cycles(a),cycles(b));
test('exclude incomplete cycles and disjoint footage',()=>{
 for(const a of [[0,1],[0,1,2],[0,2,1],[0,NaN,4]])
  assert.equal(bilateralSummary(run(a,[2,3,4])),null);
});
test('clip to shared window and retain distinct phases',()=>{
 const segments=run([0,2,4,5,8,9],[1,3,4,6,7]);
 assert.deepEqual(segments.map(s=>s.phase),['both','right','neither','both','right','neither']);
 const result=bilateralSummary(segments);
 assert.equal(result.start,1);
 assert.equal(result.end,7);
 assert.deepEqual(result.seconds,{both:2,right:2,left:0,neither:2});
});
test('coincident boundaries have no zero-length steps',()=>{
 const segments=run([0,1,2],[0,1,2]);
 assert.equal(segments.length,2);
 assert.equal(bilateralSummary(segments).share.both,50);
});
test('weight by elapsed time and mirror sides',()=>{
 const a=[0,1,2,8,10],b=[0,1,2,3,10];
 assert.equal(bilateralSummary(run(a,b)).share.left,50);
 assert.equal(bilateralSummary(run(b,a)).share.right,50);
});
