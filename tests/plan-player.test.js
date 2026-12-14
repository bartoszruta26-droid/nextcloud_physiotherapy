const assert=require('node:assert/strict');
const {queue,Player}=require('../js/plan-player-core.js');
const q=queue({items:[{title:'A',sets:2,repetitions:3,durationSeconds:5,restSeconds:2},{title:'B',durationSeconds:0}]});
assert.deepEqual(q.map(x=>[x.kind,x.seconds]),[['exercise',5],['rest',2],['exercise',5],['rest',2],['exercise',0]]);
assert.equal(q[2].set,2);assert.equal(q[0].repetitions,3);
assert.throws(()=>queue({items:[{title:'A',sets:101}]}));
assert.throws(()=>queue({items:[]}));
let t=0;const p=new Player(q,()=>t);p.start();t=2000;p.pause();assert.equal(p.remaining,3000);assert.equal(p.state,'paused');t=5000;p.start();t=8000;p.tick();assert.equal(p.state,'elapsed');assert.equal(p.index,0);p.next();assert.equal(p.state,'ready');assert.equal(p.remaining,2000);p.next();p.next();p.next();p.start();assert.equal(p.state,'manual');p.next();assert.equal(p.state,'finished');p.reset();assert.equal(p.index,0);
console.log('Plan player tests OK');

const repeated={title:'R',durationSeconds:3,restSeconds:2};assert.deepEqual(queue({items:[repeated,repeated]}).map(x=>x.kind),['exercise','rest','exercise']);
let now=0;const back=new Player(q,()=>now);assert.deepEqual(back.progress(),{completed:0,total:5,remainingTimedMs:14000,manualRemaining:1});back.start();now=1000;assert.equal(back.progress().remainingTimedMs,13000);back.next();assert.equal(back.previous(),true);assert.equal(back.remaining,5000);assert.equal(back.state,'ready');assert.equal(back.previous(),false);back.start();now=3000;back.restart();assert.equal(back.remaining,5000);assert.equal(back.state,'ready');assert.equal(back.seek(-1),false);assert.equal(back.seek(5),false);for(let i=0;i<5;i++)back.next();assert.deepEqual(back.progress(),{completed:5,total:5,remainingTimedMs:0,manualRemaining:0});assert.equal(back.previous(),true);assert.equal(back.state,'ready');

// Technical playback state only; no change to exercise prescriptions.
const original=[{kind:'exercise',title:'Synthetic',seconds:5}];
let clock=0;const isolated=new Player(original,()=>clock);
original[0].seconds=99;original.push({seconds:10});
assert.equal(isolated.steps.length,1);assert.equal(isolated.current().seconds,5);
isolated.start();clock=5000;isolated.tick();assert.equal(isolated.state,'elapsed');
isolated.next();assert.equal(isolated.state,'finished');assert.equal(isolated.current(),null);
isolated.reset();assert.equal(isolated.state,'ready');assert.equal(isolated.remaining,5000);
for(const value of [-1,0.5,NaN,Infinity,'5',86401])assert.throws(()=>new Player([{seconds:value}],()=>0));
assert.throws(()=>new Player([null],()=>0));
const zero=new Player([{seconds:0}],()=>0);zero.start();assert.equal(zero.state,'manual');zero.next();assert.equal(zero.state,'finished');
