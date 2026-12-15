const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Cine} = require('../apps/nextcloud_dicomplus/js/cine-core.js');

for (const failure of ['throw','reject']) {
 test('an active CINE stops on a failed current step, then permits explicit restart: '+failure, async()=>{
  const callbacks=[], states=[];
  let steps=0;
  const cine=new Cine({
   schedule(fn){callbacks.push(fn);return callbacks.length-1;},
   cancel(){},
   onState(active){states.push(active);},
   step(){
    if(++steps===1){
     if(failure==='throw')throw Error('synthetic step failure');
     return Promise.reject(Error('synthetic step rejection'));
    }
    return true;
   }
  });
  assert.equal(cine.start(5),true);
  await callbacks[0]();
  assert.equal(cine.active,false);
  assert.equal(cine.timer,null);
  assert.equal(callbacks.length,1);
  assert.deepEqual(states,[true,false]);
  assert.equal(cine.start(5),true);
  await callbacks[1]();
  assert.equal(steps,2);
  assert.equal(cine.active,true);
  assert.equal(callbacks.length,3);
  assert.deepEqual(states,[true,false,true]);
 });
}
