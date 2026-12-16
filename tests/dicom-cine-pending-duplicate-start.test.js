/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {Cine}=require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('duplicate start while a frame is pending does not create a second playback loop',async()=>{
 const callbacks=[],delays=[],states=[];
 let settle,steps=0;
 const cine=new Cine({
  schedule(fn,delay){callbacks.push(fn);delays.push(delay);return callbacks.length;},
  cancel(){assert.fail('no scheduled timer to cancel during a pending frame');},
  step(){return ++steps===1?new Promise(resolve=>{settle=resolve;}):false;},
  onState(active){states.push(active);},
 });
 assert.equal(cine.start(5),true);
 const pending=callbacks[0]();
 assert.equal(steps,1);
 assert.equal(cine.start(10),false);
 assert.deepEqual(delays,[200]);
 assert.deepEqual(states,[true]);
 settle(true);
 await pending;
 assert.deepEqual(delays,[200,200]);
 await callbacks[1]();
 assert.equal(steps,2);
 assert.equal(cine.active,false);
 assert.deepEqual(states,[true,false]);
});
