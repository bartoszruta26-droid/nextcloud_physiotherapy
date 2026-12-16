const test=require('node:test');
const assert=require('node:assert/strict');
const clock=require('../js/player-clock-draft.js');
test('pause preserves remaining time and resume crosses steps',()=>{
 let s=clock.start(clock.create([100,200]));
 s=clock.pause(clock.tick(s,40));
 assert.equal(clock.tick(s,1000).remaining,60);
 s=clock.tick(clock.start(s),80);
 assert.equal(s.index,1);assert.equal(s.remaining,180);
 assert.equal(clock.tick(s,180).phase,'finished');
});
test('invalid input rejected',()=>{
 for(const steps of [[],[0],[-1],[Infinity],[1.5]])assert.throws(()=>clock.create(steps),RangeError);
 assert.throws(()=>clock.tick(clock.create([1]),-1),RangeError);
});
