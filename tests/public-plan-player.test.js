const test=require('node:test');
const assert=require('node:assert/strict');
const {prepare}=require('../js/public-plan-player.js');
test('delegates to shared queue',()=>{const p={items:[]};const q=[];assert.equal(prepare(p,{queue(x){assert.equal(x,p);return q;}}),q);});
test('rejects missing core',()=>assert.throws(()=>prepare({items:[]},null),TypeError));
test('rejects malformed plan',()=>assert.throws(()=>prepare({}, {queue(){}}),TypeError));
