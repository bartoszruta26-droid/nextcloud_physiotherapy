/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {Cine}=require('../apps/nextcloud_dicomplus/js/cine-core.js');

for(const outcome of ['continue','reject']){
 test('an old pending step cannot change restarted playback: '+outcome,async()=>{
  let settle,stepCount=0,nextId=0;
  const timers=new Map(),states=[];
  const cine=new Cine({
   schedule(fn,delay){const id=++nextId;timers.set(id,{fn,delay});return id;},
   cancel(id){timers.delete(id);},
   step(){
    if(++stepCount===1)return new Promise((resolve,reject)=>{
     settle=()=>outcome==='reject'?reject(new Error('synthetic old frame')):resolve(true);
    });
    return false;
   },
   onState(value){states.push(value);},
  });
  const fire=id=>{const callback=timers.get(id).fn;timers.delete(id);return callback();};
  cine.start(5);
  const old=fire(cine.timer);
  cine.stop();
  cine.start(10);
  const current=cine.timer;
  assert.equal(timers.get(current).delay,100);
  settle();
  await old;
  assert.equal(cine.active,true);
  assert.equal(cine.timer,current);
  assert.deepEqual([...timers.keys()],[current]);
  assert.deepEqual(states,[true,false,true]);
  await fire(current);
  assert.equal(stepCount,2);
  assert.equal(cine.active,false);
  assert.equal(timers.size,0);
  assert.deepEqual(states,[true,false,true,false]);
 });
}
