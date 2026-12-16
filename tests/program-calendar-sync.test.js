const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../js/program-calendar-sync.js');
function fixture(reads,reply){
 const writes=[];
 const sync=create(require('../js/program-calendar-reconcile.js'),require('../js/program-calendar-response.js'),require('../js/program-calendar-verify.js'),{read:async()=>reads.shift(),write:async request=>{writes.push(request);if(reply instanceof Error)throw reply;return reply;}});
 return {sync,writes};
}
const desired='event',previous={etag:'"v1"',content:'old'},remote={status:200,etag:'"v1"',content:'old'},saved={status:200,etag:'"v2"',content:desired};
test('explicit confirmation required',async()=>{const {sync,writes}=fixture([]);assert.equal((await sync.run({desired})).state,'confirmation-required');assert.equal(writes.length,0);});
test('conditional creation verified',async()=>{const {sync,writes}=fixture([{status:404},saved],{status:201,etag:'"v2"'});assert.equal((await sync.run({desired,confirmed:true})).state,'confirmed-write');assert.equal(writes[0].headers['If-None-Match'],'*');});
test('conditional update verified',async()=>{const {sync,writes}=fixture([remote,saved],{status:204,etag:'"v2"'});assert.equal((await sync.run({desired,previous,confirmed:true})).state,'confirmed-write');assert.equal(writes[0].headers['If-Match'],'"v1"');});
test('conflict prevents write',async()=>{const {sync,writes}=fixture([saved]);assert.equal((await sync.run({desired,previous,confirmed:true})).state,'conflict');assert.equal(writes.length,0);});
test('denied read prevents write',async()=>{const {sync,writes}=fixture([{status:403}]);assert.equal((await sync.run({desired,confirmed:true})).state,'read-failed');assert.equal(writes.length,0);});
test('uncertain write reconciled without retry',async()=>{const {sync,writes}=fixture([remote,saved],new Error('timeout'));assert.equal((await sync.run({desired,previous,confirmed:true})).state,'confirmed-write');assert.equal(writes.length,1);});
test('explicit cancellation verified',async()=>{const {sync,writes}=fixture([remote,{status:404}],{status:204});assert.equal((await sync.run({previous,cancel:true,confirmed:true})).state,'confirmed-deletion');assert.equal(writes[0].action,'delete');});
test('denied write not retried',async()=>{const {sync,writes}=fixture([remote],{status:403});assert.equal((await sync.run({desired,previous,confirmed:true})).state,'denied');assert.equal(writes.length,1);});
