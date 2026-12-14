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

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
test('repeated pauses preserve the accumulated active time of a step', () => {
    let now = 100;
    const player = new Player(queue({items: [{title: 'A', durationSeconds: 7}]}), () => now);
    player.start();
    now += 1_000;
    player.pause();
    assert.equal(player.remaining, 6_000);
    now += 50_000;
    assert.equal(player.tick(), 6_000);
    player.start();
    now += 2_500;
    player.pause();
    assert.equal(player.remaining, 3_500);
    now += 100_000;
    player.start();
    now += 3_499;
    assert.equal(player.tick(), 1);
    assert.equal(player.state, 'running');
    now += 1;
    assert.equal(player.tick(), 0);
    assert.equal(player.state, 'elapsed');
    assert.equal(player.index, 0);
});

test('moving forward or backward discards the previous clock deadline', () => {
    let now = 0;
    const player = new Player(queue({items: [
        {title: 'A', durationSeconds: 3},
        {title: 'B', durationSeconds: 6}
    ]}), () => now);
    player.start();
    now = 2_000;
    player.next();
    now = 100_000;
    assert.equal(player.tick(), 6_000);
    assert.equal(player.state, 'ready');
    assert.equal(player.deadline, null);
    player.start();
    now += 1_000;
    assert.equal(player.tick(), 5_000);
    assert.equal(player.previous(), true);
    assert.equal(player.tick(), 3_000);
    assert.equal(player.deadline, null);
});

const uiScript=fs.readFileSync(path.join(__dirname,'../js/plan-player.js'),'utf8');
test('closing the player restores the opening control only while it is still attached',()=>{
 const nodes=new Map();
 const doc={hidden:false,activeElement:null,addEventListener(){},getElementById(id){
  if(!nodes.has(id))nodes.set(id,{id,isConnected:true,checked:false,textContent:'',hidden:true,
   addEventListener(_type,fn){this.click=fn;},
   focus(){this.focusCalls=(this.focusCalls??0)+1;doc.activeElement=this;},
   contains(n){return n===this||n?.id.startsWith('physio-player-');}});
  return nodes.get(id);
 }};
 const window={addEventListener(){}};
 vm.runInNewContext(uiScript,{document:doc,window,PhysioPlanPlayer:{queue,Player},performance:{now:()=>0},setInterval(){return 1;},clearInterval(){}});
 const opener=doc.getElementById('synthetic-plan-opener');
 const title=doc.getElementById('physio-player-title');
 const close=doc.getElementById('physio-player-close');
 const root=doc.getElementById('physio-plan-player');
 const plan={items:[{title:'Synthetic exercise',durationSeconds:5}]};
 opener.focus();
 window.PhysioPlayerUI.open(plan);
 assert.equal(doc.activeElement,title);
 assert.equal(root.hidden,false);
 close.focus();close.click();
 assert.equal(root.hidden,true);
 assert.equal(doc.activeElement,opener);
 opener.focus();
 window.PhysioPlayerUI.open(plan);
 opener.isConnected=false;
 const calls=opener.focusCalls;
 close.click();
 assert.equal(opener.focusCalls,calls);
});
