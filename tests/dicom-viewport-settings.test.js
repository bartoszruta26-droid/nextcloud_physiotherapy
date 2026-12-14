const assert=require('node:assert/strict');
const {defaults,manualWindow,renderWindow,zoomFactor,panBounds}=require('../apps/nextcloud_dicomplus/js/viewport-settings.js');
const a=defaults(),b=defaults();a.window=manualWindow(40,80);a.invert=true;
assert.equal(b.window,null);assert.equal(b.invert,false);
assert.deepEqual(renderWindow({center:5,width:10,inverted:false},a),{center:40,width:80,inverted:true});
assert.deepEqual(renderWindow({center:6,width:12,inverted:true},a),{center:40,width:80,inverted:false});
assert.deepEqual(renderWindow({center:5,width:10,inverted:true},b),{center:5,width:10,inverted:true});
assert.throws(()=>manualWindow(NaN,1));assert.throws(()=>manualWindow(0,0));assert.throws(()=>manualWindow('1',2));
assert.equal(zoomFactor(8),4);assert.equal(zoomFactor(0.5),1);assert.throws(()=>zoomFactor(Infinity));
assert.deepEqual(panBounds(400,200,200,200,500,-50),{x:100,y:0});
assert.deepEqual(panBounds(400,400,200,200,-50,-500),{x:-50,y:-100});
console.log('DICOM independent viewport settings tests OK');

 // Technical parameter and state tests, not validation of medical images.
 assert.notEqual(defaults(),defaults());
 assert.deepEqual(defaults(),{window:null,invert:false,zoom:1,x:0,y:0});
 assert.deepEqual(manualWindow(-1e14,1),{center:-1e14,width:1});
 assert.deepEqual(manualWindow(1e14,1e14),{center:1e14,width:1e14});
 assert.throws(()=>manualWindow(1e14+1,1));
 assert.throws(()=>manualWindow(0,1e14+1));
 assert.throws(()=>manualWindow(0,0.999));
 assert.throws(()=>manualWindow(0,Infinity));
 assert.throws(()=>manualWindow(0,'2'));
 assert.deepEqual([zoomFactor(1),zoomFactor(2.5),zoomFactor(4)],[1,2.5,4]);
 console.log('Additional technical viewport regressions OK');
