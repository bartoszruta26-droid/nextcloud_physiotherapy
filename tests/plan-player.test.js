const assert=require('node:assert/strict');
const {queue,Player}=require('../js/plan-player-core.js');
const q=queue({items:[{title:'A',sets:2,repetitions:3,durationSeconds:5,restSeconds:2},{title:'B',durationSeconds:0}]});
assert.deepEqual(q.map(x=>[x.kind,x.seconds]),[['exercise',5],['rest',2],['exercise',5],['rest',2],['exercise',0]]);
assert.equal(q[2].set,2);assert.equal(q[0].repetitions,3);
assert.throws(()=>queue({items:[{title:'A',sets:101}]}));
assert.throws(()=>queue({items:[]}));
let t=0;const p=new Player(q,()=>t);p.start();t=2000;p.pause();assert.equal(p.remaining,3000);assert.equal(p.state,'paused');t=5000;p.start();t=8000;p.tick();assert.equal(p.state,'elapsed');assert.equal(p.index,0);p.next();assert.equal(p.state,'ready');assert.equal(p.remaining,2000);p.next();p.next();p.next();p.start();assert.equal(p.state,'manual');p.next();assert.equal(p.state,'finished');p.reset();assert.equal(p.index,0);
console.log('Plan player tests OK');
