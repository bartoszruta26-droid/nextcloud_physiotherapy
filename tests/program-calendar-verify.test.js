const test=require('node:test');
const assert=require('node:assert/strict');
const {verify}=require('../js/program-calendar-verify.js');
const base={action:'update',expected:'event',receipt:{state:'verify-content',etag:'"v1"'},observed:{status:200,etag:'"v1"',content:'event'}};
test('matching write confirmed',()=>assert.deepEqual(verify(base),{state:'confirmed-write',etag:'"v1"'}));
test('create also verified',()=>assert.equal(verify({...base,action:'create'}).state,'confirmed-write'));
test('changed etag conflicts',()=>assert.equal(verify({...base,observed:{...base.observed,etag:'"v2"'}}).state,'conflict'));
test('different content conflicts',()=>assert.equal(verify({...base,observed:{...base.observed,content:'other'}}).state,'conflict'));
test('weak etag not accepted',()=>assert.equal(verify({...base,receipt:{...base.receipt,etag:'W/"v1"'},observed:{...base.observed,etag:'W/"v1"'}}).state,'conflict'));
test('missing observation unconfirmed',()=>assert.equal(verify({...base,observed:null}).state,'unconfirmed'));
test('denied read unconfirmed',()=>assert.equal(verify({...base,observed:{status:403}}).state,'unconfirmed'));
test('deletion requires missing resource',()=>assert.equal(verify({action:'delete',receipt:{state:'verify-deletion'},observed:{status:404}}).state,'confirmed-deletion'));
test('existing resource not confirmed deleted',()=>assert.equal(verify({action:'delete',receipt:{state:'verify-deletion'},observed:{status:200}}).state,'unconfirmed'));
test('invalid action rejected',()=>assert.throws(()=>verify({action:'none'})));

test('missing write etag can be reconciled by exact readback',()=>assert.deepEqual(verify({...base,receipt:{state:'reconcile-required'}}),{state:'confirmed-write',etag:'"v1"'}));
test('reconciliation rejects differing content',()=>assert.equal(verify({...base,receipt:{state:'reconcile-required'},observed:{...base.observed,content:'other'}}).state,'conflict'));
test('reconciliation rejects missing readback etag',()=>assert.equal(verify({...base,receipt:{state:'reconcile-required'},observed:{...base.observed,etag:undefined}}).state,'conflict'));
test('denied receipt cannot be reconciled as success',()=>assert.equal(verify({...base,receipt:{state:'denied'}}).state,'unconfirmed'));
