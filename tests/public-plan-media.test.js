const test=require('node:test');
const assert=require('node:assert/strict');
const {describe}=require('../js/public-plan-media.js');
test('missing item rejected',()=>assert.equal(describe(null),null));
test('external URL not propagated',()=>assert.deepEqual(describe({title:'Test',url:'https://example.invalid'}),{title:'Test',available:false}));
test('invalid title omitted',()=>assert.equal(describe({title:42}).title,''));
test('model immutable',()=>assert.ok(Object.isFrozen(describe({}))));
