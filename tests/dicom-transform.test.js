const assert=require('node:assert/strict');
const {dimensions,fit,css}=require('../apps/nextcloud_dicomplus/js/view-transform.js');
assert.deepEqual(dimensions(512,256,90),{width:256,height:512});
assert.deepEqual(dimensions(512,256,180),{width:512,height:256});
assert.equal(fit(512,256,0,256,256),0.5);
assert.equal(fit(512,256,90,256,256),0.5);
assert.equal(css(90,2,true,false),'translate(-50%, -50%) rotate(90deg) scale(-2,2)');
assert.throws(()=>fit(0,256,0,100,100));assert.throws(()=>css(12,1,false,false));
console.log('DICOM transform tests OK');

{
// CSS view geometry only: no medical image or calibration claims.
const test=require('node:test');
const unsafe=90*1e15;
test('negative quarter turn',()=>assert.deepEqual(dimensions(512,256,-90),{width:256,height:512}));
test('full turns preserve dimensions',()=>assert.deepEqual(dimensions(512,256,720),{width:512,height:256}));
test('unsafe dimension rotation rejected',()=>assert.throws(()=>dimensions(512,256,unsafe)));
test('unsafe css rotation rejected',()=>assert.throws(()=>css(unsafe,1,false,false)));
test('underflow fit rejected',()=>assert.throws(()=>fit(Number.MAX_VALUE,1,0,Number.MIN_VALUE,1)));
test('underflow after rotation rejected',()=>assert.throws(()=>fit(Number.MAX_VALUE,1,90,1,Number.MIN_VALUE)));
test('positive tiny fit retained',()=>assert.equal(fit(2,1,0,1e-300,1),5e-301));
test('fit remains capped',()=>assert.equal(fit(1,1,0,100,100),4));
test('negative turn fit',()=>assert.equal(fit(512,256,-90,256,128),0.25));
test('css flips retained',()=>assert.equal(css(-90,2,true,true),'translate(-50%, -50%) rotate(-90deg) scale(-2,-2)'));
}
