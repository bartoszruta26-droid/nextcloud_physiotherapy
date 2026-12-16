const test=require('node:test');
const assert=require('node:assert/strict');
const {run}=require('../js/program-calendar-batch.js');
const items=[{id:'a',desired:'one'},{id:'b',desired:'two'}];
function fixture(states){const calls=[];return {calls,resolve:id=>({run:async args=>{calls.push({id,args});return {state:states.shift()};}})};}
test('confirmation required before resolving transport',async()=>{const f=fixture([]);assert.equal((await run(items,f.resolve)).state,'confirmation-required');assert.equal(f.calls.length,0);});
test('sequential successful batch',async()=>{const f=fixture(['confirmed-write','none']);assert.equal((await run(items,f.resolve,true)).state,'complete');assert.deepEqual(f.calls.map(x=>x.id),['a','b']);});
test('duplicate rejected before any write',async()=>{const f=fixture([]);await assert.rejects(run([items[0],items[0]],f.resolve,true));assert.equal(f.calls.length,0);});
test('conflict isolated from other item',async()=>{const f=fixture(['conflict','confirmed-write']);const result=await run(items,f.resolve,true);assert.equal(result.state,'partial');assert.equal(f.calls.length,2);});
test('denial stops remaining writes',async()=>{const f=fixture(['denied']);const result=await run(items,f.resolve,true);assert.equal(result.results[1].state,'not-attempted');assert.equal(f.calls.length,1);});
test('uncertain result stops remaining writes',async()=>{const f=fixture(['unconfirmed']);assert.equal((await run(items,f.resolve,true)).results[1].state,'not-attempted');});
test('batch size bounded',async()=>{await assert.rejects(run(Array.from({length:101},(_,i)=>({id:String(i)})),()=>{},true));});
test('cancellation requires explicit flag',async()=>{const f=fixture(['none']);await run([{id:'a',cancel:'true'}],f.resolve,true);assert.equal(f.calls[0].args.cancel,false);});
