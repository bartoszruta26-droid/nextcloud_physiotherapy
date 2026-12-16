/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {Cine}=require('../apps/nextcloud_dicomplus/js/cine-core.js');

test('a restart requested from the natural stop notification owns exactly one timer',async()=>{
 const timers=new Map(),states=[],delays=[];
 let nextId=0,steps=0,restart=true,restarted;
 const cine=new Cine({
   schedule(fn,delay){const id=++nextId;timers.set(id,fn);delays.push(delay);return id;},
   cancel(id){timers.delete(id);},
   step(){steps++;return false;},
   onState(active){
     states.push(active);
     if(!active&&restart){restart=false;restarted=cine.start(10);}
   },
 });
 const fire=async id=>{const fn=timers.get(id);assert.ok(fn);timers.delete(id);await fn();};
 assert.equal(cine.start(5),true);
 await fire(cine.timer);
 assert.equal(restarted,true);
 assert.equal(cine.active,true);
 assert.deepEqual(states,[true,false,true]);
 assert.deepEqual(delays,[200,100]);
 assert.deepEqual([...timers.keys()],[cine.timer]);
 await fire(cine.timer);
 assert.equal(steps,2);
 assert.equal(cine.active,false);
 assert.equal(cine.timer,null);
 assert.equal(timers.size,0);
 assert.deepEqual(states,[true,false,true,false]);
});
