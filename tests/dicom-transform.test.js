const assert=require('node:assert/strict');
const {dimensions,fit,css}=require('../apps/nextcloud_dicomplus/js/view-transform.js');
assert.deepEqual(dimensions(512,256,90),{width:256,height:512});
assert.deepEqual(dimensions(512,256,180),{width:512,height:256});
assert.equal(fit(512,256,0,256,256),0.5);
assert.equal(fit(512,256,90,256,256),0.5);
assert.equal(css(90,2,true,false),'translate(-50%, -50%) rotate(90deg) scale(-2,2)');
assert.throws(()=>fit(0,256,0,100,100));assert.throws(()=>css(12,1,false,false));
console.log('DICOM transform tests OK');
