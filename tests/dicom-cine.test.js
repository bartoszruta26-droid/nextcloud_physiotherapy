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
