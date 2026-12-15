const assert=require('node:assert/strict');
const {layout,navigate}=require('../apps/nextcloud_dicomplus/js/multiview-state.js');
assert.deepEqual(layout(1,3),{count:1,active:0,columns:1});
assert.deepEqual(layout(4,2),{count:4,active:2,columns:2});
assert.throws(()=>layout(5,0));assert.throws(()=>layout(0,0));
assert.equal(navigate(0,0,'next'),null);
assert.equal(navigate(0,3,'next'),1);assert.equal(navigate(2,3,'next'),null);
assert.equal(navigate(2,3,'first'),0);assert.equal(navigate(0,3,'last'),2);
assert.equal(navigate(0,3,2),2);assert.equal(navigate(0,3,3),null);
const stackIndices=[0,2,1,0];stackIndices[1]=navigate(stackIndices[1],5,'next');
assert.deepEqual(stackIndices,[0,3,1,0]);
console.log('DICOM multiview state tests OK');

 // Pure interface-state tests, not validation of DICOM image rendering.
 for(const count of [1,2,3,4])for(let active=0;active<8;active++){
  assert.deepEqual(layout(count,active),{count,active:Math.min(active,count-1),columns:count===1?1:2});
 }
 for(const invalid of [-1,0,1.5,5,NaN,'2'])assert.throws(()=>layout(invalid,0));
 for(const invalid of [-1,0.5,NaN,'0'])assert.throws(()=>layout(2,invalid));
 for(let length=1;length<=8;length++)for(let index=0;index<length;index++){
  assert.equal(navigate(index,length,'previous'),index>0?index-1:null);
  assert.equal(navigate(index,length,'next'),index+1<length?index+1:null);
  assert.equal(navigate(index,length,'first'),index===0?null:0);
  assert.equal(navigate(index,length,'last'),index===length-1?null:length-1);
  assert.equal(navigate(index,length,index),null);
  for(let target=0;target<length;target++)assert.equal(navigate(index,length,target),target===index?null:target);
 }
 for(const command of ['unknown','1',NaN,Infinity,-1,1.5])assert.equal(navigate(0,3,command),null);
 for(const length of [-1,0,1.5,NaN,'3'])assert.equal(navigate(0,length,'next'),null);
 for(const index of [-1,3,0.5,NaN,'0'])assert.equal(navigate(index,3,'next'),null);
 const original=layout(4,3);assert.deepEqual(layout(2,original.active),{count:2,active:1,columns:2});assert.equal(original.active,3);
 console.log('Additional layout and navigation state regressions OK');

{
const test=require('node:test');
const unsafe=Number.MAX_SAFE_INTEGER+1;
test('unsafe active panel rejected',()=>assert.throws(()=>layout(4,unsafe)));
test('unsafe series length rejected',()=>assert.equal(navigate(0,unsafe,'next'),null));
test('unsafe last target rejected',()=>assert.equal(navigate(0,unsafe,'last'),null));
test('unsafe numeric index rejected',()=>assert.equal(navigate(unsafe,unsafe+2,'previous'),null));
test('unsafe explicit target rejected',()=>assert.equal(navigate(0,unsafe+2,unsafe),null));
test('maximum safe length permits last',()=>assert.equal(navigate(0,Number.MAX_SAFE_INTEGER,'last'),Number.MAX_SAFE_INTEGER-1));
test('safe active index clamped',()=>assert.deepEqual(layout(2,Number.MAX_SAFE_INTEGER),{count:2,active:1,columns:2}));
test('empty series unchanged',()=>assert.equal(navigate(0,0,'next'),null));
test('last slice cannot advance',()=>assert.equal(navigate(3,4,'next'),null));
test('layout shrink retains valid active panel',()=>assert.deepEqual(layout(1,3),{count:1,active:0,columns:1}));
}
