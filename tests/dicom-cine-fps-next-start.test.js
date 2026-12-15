const assert=require('node:assert/strict');
const {test}=require('node:test');
const {Cine}=require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('an active CINE keeps its cadence; the next explicit start uses the new rate',async()=>{
 const callbacks=[], delays=[], cancels=[], states=[];
 let steps=0;
 const cine=new Cine({
  schedule(fn,delay){callbacks.push(fn);delays.push(delay);return callbacks.length-1;},
  cancel(handle){cancels.push(handle);},
  step(){steps++;return true;},
  onState(active){states.push(active);}
 });
 assert.equal(cine.start(2),true);
 assert.equal(cine.start(10),false);
 assert.deepEqual(delays,[500]);
 await callbacks[0]();
 assert.deepEqual(delays,[500,500]);
 cine.stop();
 assert.deepEqual(cancels,[1]);
 assert.equal(cine.start(10),true);
 await callbacks[1]();
 assert.equal(steps,1);
 assert.deepEqual(delays,[500,500,100]);
 await callbacks[2]();
 assert.equal(steps,2);
 assert.deepEqual(delays,[500,500,100,100]);
 assert.deepEqual(states,[true,false,true]);
});
