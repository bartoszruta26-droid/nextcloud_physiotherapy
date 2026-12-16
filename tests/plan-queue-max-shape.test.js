/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const {queue,Player}=require('../js/plan-player-core.js');

test('maximum technical plan shape expands in order and does not add a final rest',()=>{
  const items=Object.freeze(Array.from({length:100},(_,i)=>Object.freeze({
    title:'Synthetic '+i, notes:'Fixture note '+i,sets:100,durationSeconds:0,restSeconds:1
  })));
  const steps=queue({items});
  assert.equal(steps.length,19999);
  for(let i=0;i<items.length;i++){
    const boundary=200*i;
    const start=steps[boundary],last=steps[boundary+198];
    assert.deepEqual([start.kind,start.title,start.set,start.notes],['exercise',items[i].title,1,items[i].notes]);
    assert.deepEqual([last.kind,last.title,last.set],['exercise',items[i].title,100]);
    if(i<99) assert.deepEqual([steps[boundary+199].kind,steps[boundary+199].seconds],['rest',1]);
  }
  const player=new Player(steps,()=>0);
  assert.deepEqual(player.progress(),{completed:0,total:19999,remainingTimedMs:9999000,manualRemaining:10000});
  for(const invalid of [[...items,items[0]],[{...items[0],sets:101}]]){
    assert.throws(()=>queue({items:invalid}));
  }
});
