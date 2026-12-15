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
