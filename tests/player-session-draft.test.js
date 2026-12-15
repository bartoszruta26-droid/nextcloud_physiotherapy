const test=require('node:test');
const assert=require('node:assert/strict');
const clock=require('../js/player-clock-draft.js');
const {create}=require('../js/player-session-draft.js');
test('announces step transitions and cancels on pause or finish',()=>{
 const spoken=[];let cancels=0;
 const session=create(clock,{speak:t=>spoken.push(t),cancel:()=>cancels++},[{label:'A',duration:100},{label:'B',duration:200}]);
 session.start();session.tick(100);session.pause();session.tick(1000);
 assert.deepEqual(spoken,['A','B']);assert.equal(session.snapshot().remaining,200);
 session.start();session.tick(200);assert.equal(session.snapshot().phase,'finished');assert.equal(cancels,2);
});

test('idle and repeated terminal events do not cancel unrelated speech',()=>{
 let cancels=0;
 const session=create(clock,{speak(){},cancel:()=>cancels++},[{label:'A',duration:10}]);
 session.pause();session.tick(1);assert.equal(cancels,0);
 session.start();session.pause();session.pause();assert.equal(cancels,1);
 session.start();session.tick(10);session.tick(10);session.pause();assert.equal(cancels,2);
});
