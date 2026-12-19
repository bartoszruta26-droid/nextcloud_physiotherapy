/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {grow}=require('./segment-region-grow.js');
const base={nx:3,ny:3,nz:3,values:new Float32Array(27),seed:[0,0,0],low:1,high:2};
base.values[0]=1;base.values[13]=2;base.values[26]=1;
assert.equal(grow(base).count,1);
assert.equal(grow({...base,connectivity:18}).count,1);
assert.equal(grow({...base,connectivity:26}).count,3);
assert.equal(grow({...base,seed:[1,0,0]}).count,0);
const allowed=new Uint8Array(27);allowed[0]=1;
assert.equal(grow({...base,allowed,connectivity:26}).count,1);
assert.throws(()=>grow({...base,connectivity:26,maxVoxels:2}),/budget/);
assert.throws(()=>grow({...base,seed:[-1,0,0]}),/Invalid/);
assert.throws(()=>grow({...base,low:3}),/Invalid/);
console.log('Region growing tests passed');
