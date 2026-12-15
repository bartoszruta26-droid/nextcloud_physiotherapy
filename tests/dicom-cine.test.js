const assert=require('node:assert/strict');
const {Cine,nextFrame,interval}=require('../apps/nextcloud_dicomplus/js/cine-core.js');
assert.equal(nextFrame(0,0,true),null);
assert.equal(nextFrame(0,1,true),null);
assert.equal(nextFrame(0,3,false),1);
assert.equal(nextFrame(2,3,false),null);
assert.equal(nextFrame(2,3,true),0);
assert.equal(interval(5),200);
assert.throws(()=>interval(0));
assert.throws(()=>interval(11));
{
 const states=[];
 let scheduled=0,steps=0;
 const cine=new Cine({
  schedule(){scheduled++;return scheduled;},cancel(){},step(){steps++;return true;},
  onState(active){states.push(active);if(active)cine.stop();},
 });
 cine.start(5);
 assert.equal(cine.active,false);
 assert.equal(cine.timer,null);
 assert.equal(scheduled,0);
 assert.equal(steps,0);
 assert.deepEqual(states,[true,false]);
}
(async()=>{
 let pending=null,states=[],steps=0;
 const cine=new Cine({schedule:(fn,delay)=>{assert.equal(delay,200);pending=fn;return 1;},cancel:()=>{pending=null;},step:async()=>++steps<2,onState:v=>states.push(v)});
 assert.equal(cine.start(5),true);assert.equal(cine.start(5),false);
 await pending();assert.equal(steps,1);assert.equal(cine.active,true);
 await pending();assert.equal(steps,2);assert.equal(cine.active,false);
 assert.deepEqual(states,[true,false]);
 cine.start(5);const stale=pending;cine.stop();await stale();assert.equal(steps,2);
 let resolve;const slow=new Cine({schedule:fn=>{pending=fn;return 1;},cancel:()=>{pending=null;},step:()=>new Promise(r=>resolve=r),onState:()=>{}});
 slow.start(5);const run=pending();slow.stop();resolve(true);await run;assert.equal(slow.active,false);
 console.log('DICOM cine tests OK');
})().catch(e=>{console.error(e);process.exitCode=1;});

{
const test=require('node:test');
function playback(failAt=Infinity,step=async()=>true){let attempts=0,steps=0,callbacks=[],states=[],cancelled=[];const cine=new Cine({schedule(fn){if(++attempts===failAt)throw Error('clock');callbacks.push(fn);return attempts-1;},cancel(h){cancelled.push(h);},step:async()=>{steps++;return step();},onState(v){states.push(v);}});return {cine,callbacks,states,cancelled,attempts:()=>attempts,steps:()=>steps};}
const cases=[
 ['first schedule failure result',()=>{let h=playback(1);assert.equal(h.cine.start(5),false);}],
 ['first failure inactive',()=>{let h=playback(1);try{h.cine.start(5);}catch{}assert.equal(h.cine.active,false);}],
 ['first failure state transitions',()=>{let h=playback(1);try{h.cine.start(5);}catch{}assert.deepEqual(h.states,[true,false]);}],
 ['restart after failure',()=>{let h=playback(1);try{h.cine.start(5);}catch{}assert.equal(h.cine.start(5),true);assert.equal(h.callbacks.length,1);}],
 ['reschedule failure',async()=>{let h=playback(2);h.cine.start(5);await h.callbacks[0]();assert.equal(h.cine.active,false);}],
 ['reschedule state',async()=>{let h=playback(2);h.cine.start(5);try{await h.callbacks[0]();}catch{}assert.deepEqual(h.states,[true,false]);}],
 ['normal next frame',async()=>{let h=playback();assert.equal(h.cine.start(5),true);await h.callbacks[0]();assert.equal(h.steps(),1);assert.equal(h.callbacks.length,2);}],
 ['stop cancels handle zero',()=>{let h=playback();h.cine.start(5);h.cine.stop();assert.deepEqual(h.cancelled,[0]);}],
 ['stale tick after stop',async()=>{let h=playback();h.cine.start(5);h.cine.stop();await h.callbacks[0]();assert.equal(h.steps(),0);}],
 ['natural finish',async()=>{let h=playback(Infinity,async()=>false);h.cine.start(5);await h.callbacks[0]();assert.equal(h.cine.active,false);assert.deepEqual(h.states,[true,false]);}]];
for(const [name,check] of cases)test(name,check);
}

{
const test=require('node:test');
function cancelling(fail=true){const states=[],callbacks=[],cancels=[];let steps=0;const cine=new Cine({schedule(fn){callbacks.push(fn);return callbacks.length-1;},cancel(handle){cancels.push(handle);if(fail)throw Error('cancel fixture');},step(){steps++;return true;},onState(v){states.push(v);}});return {cine,states,callbacks,cancels,steps:()=>steps};}
test('cancel error cannot escape stop',()=>{let h=cancelling();h.cine.start(5);h.cine.stop();});
test('cancel error leaves inactive state',()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}assert.equal(h.cine.active,false);});
test('cancel error clears timer handle',()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}assert.equal(h.cine.timer,null);});
test('cancel error emits stopped notification',()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}assert.deepEqual(h.states,[true,false]);});
test('restart works after cancel failure',()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}assert.equal(h.cine.start(5),true);});
test('stale callback cannot step after failure',async()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}await h.callbacks[0]();assert.equal(h.steps(),0);});
test('repeat stop does not cancel twice',()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}try{h.cine.stop();}catch{}assert.deepEqual(h.cancels,[0]);});
test('successful cancel unchanged',()=>{let h=cancelling(false);h.cine.start(5);h.cine.stop();assert.deepEqual(h.cancels,[0]);assert.deepEqual(h.states,[true,false]);});
test('stop before start has no side effects',()=>{let h=cancelling();h.cine.stop();assert.deepEqual(h.states,[]);assert.deepEqual(h.cancels,[]);});
test('fresh callback progresses after restart',async()=>{let h=cancelling();h.cine.start(5);try{h.cine.stop();}catch{}h.cine.start(5);assert.equal(h.callbacks.length,2);await h.callbacks[1]();assert.equal(h.steps(),1);});
}

{
const notifyTest=require('node:test');
function notifyFixture(){const callbacks=[],states=[],cancelled=[];let fail=true;const cine=new Cine({schedule(fn){callbacks.push(fn);return callbacks.length-1;},cancel(h){cancelled.push(h);},step(){return true;},onState(v){states.push(v);if(v&&fail)throw Error('fixture notification');}});return {cine,callbacks,states,cancelled,recover(){fail=false;}};}
notifyTest('failed start notification returns false',()=>{const h=notifyFixture();assert.equal(h.cine.start(5),false);});
notifyTest('failed start notification leaves inactive state',()=>{const h=notifyFixture();try{h.cine.start(5);}catch{}assert.equal(h.cine.active,false);assert.equal(h.cine.timer,null);});
notifyTest('failed start notification schedules nothing',()=>{const h=notifyFixture();try{h.cine.start(5);}catch{}assert.equal(h.callbacks.length,0);});
notifyTest('failed start notification allows restart',()=>{const h=notifyFixture();try{h.cine.start(5);}catch{}h.recover();assert.equal(h.cine.start(5),true);assert.equal(h.callbacks.length,1);});
notifyTest('failed start notification publishes stopped state',()=>{const h=notifyFixture();try{h.cine.start(5);}catch{}assert.deepEqual(h.states,[true,false]);});
notifyTest('failed start notification followed by stop does not notify twice',()=>{const h=notifyFixture();try{h.cine.start(5);}catch{}h.cine.stop();assert.deepEqual(h.states,[true,false]);});
notifyTest('normal notification unchanged',()=>{const h=notifyFixture();h.recover();assert.equal(h.cine.start(5),true);h.cine.stop();assert.deepEqual(h.states,[true,false]);assert.deepEqual(h.cancelled,[0]);});
notifyTest('both failing notifications leave inactive state',()=>{const cine=new Cine({schedule(){throw Error('unexpected timer');},cancel(){},step(){return true;},onState(){throw Error('fixture');}});assert.equal(cine.start(5),false);assert.equal(cine.active,false);assert.equal(cine.timer,null);});
notifyTest('replacement generation survives a failed earlier notification',()=>{let first=true;const callbacks=[];const cine=new Cine({schedule(fn){callbacks.push(fn);return callbacks.length-1;},cancel(){},step(){return true;},onState(v){if(v&&first){first=false;cine.stop();cine.start(5);throw Error('old callback');}}});assert.equal(cine.start(5),false);assert.equal(cine.active,true);assert.equal(callbacks.length,1);});
notifyTest('successful generation executes a step',async()=>{const h=notifyFixture();h.recover();h.cine.start(5);await h.callbacks[0]();assert.equal(h.callbacks.length,2);});
}

{
const test=require('node:test');
function stopFailureFixture({failSchedule=false,more=false}={}){
 const callbacks=[],states=[],cancelled=[];
 let fail=true;
 const cine=new Cine({schedule(fn){if(failSchedule)throw Error('schedule fixture');callbacks.push(fn);return callbacks.length-1;},cancel(h){cancelled.push(h);},step(){return more;},onState(v){states.push(v);if(!v&&fail)throw Error('stop notification fixture');}});
 return {cine,callbacks,states,cancelled,recover(){fail=false;}};
}
test('stop notification failure does not escape explicit stop',()=>{
 const h=stopFailureFixture();h.cine.start(5);h.cine.stop();
 assert.equal(h.cine.active,false);assert.equal(h.cine.timer,null);assert.deepEqual(h.cancelled,[0]);
 h.recover();assert.equal(h.cine.start(5),true);
});
test('stop notification failure does not reject natural completion',async()=>{
 const h=stopFailureFixture();h.cine.start(5);await h.callbacks[0]();
 assert.equal(h.cine.active,false);assert.equal(h.cine.timer,null);assert.deepEqual(h.states,[true,false]);
});
test('schedule failure with failed stop notification still returns false',()=>{
 const h=stopFailureFixture({failSchedule:true});assert.equal(h.cine.start(5),false);
 assert.equal(h.cine.active,false);assert.equal(h.cine.timer,null);
});
}
