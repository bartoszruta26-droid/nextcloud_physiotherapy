const test=require('node:test');
const assert=require('node:assert/strict');
const {prepare}=require('../js/public-plan-player.js');
const core=require('../js/plan-player-core.js');
test('delegates public exercise fields to shared queue',()=>{
 const p={patientId:'fixture',items:[{title:'Synthetic',notes:'private',exerciseId:'fixture',sets:2}]};
 const q=[];
 assert.equal(prepare(p,{queue(x){assert.deepEqual(x,{items:[{title:'Synthetic',sets:2}]});return q;}}),q);
 assert.equal(p.items[0].notes,'private');
});
test('rejects missing core',()=>assert.throws(()=>prepare({items:[]},null),TypeError));
test('rejects malformed plan',()=>assert.throws(()=>prepare({},core),TypeError));
test('rejects empty plan',()=>assert.throws(()=>prepare({items:[]},core),TypeError));
test('rejects sparse plan',()=>assert.throws(()=>prepare({items:Array(1)},core),TypeError));
test('rejects oversized plan',()=>assert.throws(()=>prepare({items:Array(101).fill({title:'Synthetic'})},core),TypeError));
test('preserves technical playback and omits notes',()=>{
 const item=Object.freeze({title:'Synthetic',notes:'private',section:'Warmup',instructions:'Fixture',sets:2,repetitions:3,durationSeconds:5,restSeconds:2});
 const q=prepare({items:[item]},core);
 assert.deepEqual(q.map(s=>[s.kind,s.seconds]),[['exercise',5],['rest',2],['exercise',5]]);
 assert.equal(q[0].notes,'');assert.equal(q[0].instructions,'Fixture');assert.equal(q[0].repetitions,3);
 assert.equal(item.notes,'private');
});
