/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const {summary}=require('../js/plan-copy.js');
const {queue,Player}=require('../js/plan-player-core.js');

function check(plan){
 const steps=queue(plan),listed=summary(plan),player=new Player(steps,()=>0);
 const p=player.progress();
 assert.equal(listed.exercises,plan.items.length);
 assert.equal(listed.steps,p.total);
 assert.equal(listed.timedSeconds*1000,p.remainingTimedMs);
 assert.equal(listed.manualSteps,p.manualRemaining);
 assert.equal(steps.at(-1).kind,'exercise');
}
test('listing agrees with playback for mixed zero, timed and repeated synthetic steps',()=>{
 const item=(sets,durationSeconds,restSeconds,section='')=>({title:'Próba',section,sets,durationSeconds,restSeconds,repetitions:0});
 for(const a of [item(0,0,0),item(0,0,5),item(2,3,0),item(2,3,5)]){
  for(const b of [item(0,2,0),item(2,0,5),item(3,3,4,'Grupa B')]){
   check({items:[a,b]});
   check({items:[b,a]});
  }
  check({items:[a]});
 }
});
test('maximum valid synthetic queue still omits the final rest in both views',()=>{
 const items=Array.from({length:100},(_,n)=>({title:'Próba '+n,section:'',sets:100,durationSeconds:3,restSeconds:2,repetitions:0}));
 const plan={items};
 assert.equal(summary(plan).steps,19999);
 check(plan);
});
