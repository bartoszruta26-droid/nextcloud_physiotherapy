const assert=require('node:assert/strict');
const {statistics}=require('../apps/nextcloud_dicomplus/js/roi-statistics.js');
const image={rows:2,cols:2,values:Float64Array.from([1,2,3,4])};
const r=statistics(image,'rectangle',[[0,0],[1,1]]);
assert.deepEqual({...r,sd:0},{count:4,min:1,max:4,mean:2.5,sd:0});
assert.ok(Math.abs(r.sd-Math.sqrt(1.25))<1e-12);
assert.deepEqual(statistics(image,'rectangle',[[.5,.5],[1,1]]),{count:1,min:4,max:4,mean:4,sd:0});
assert.deepEqual(statistics(image,'rectangle',[[1,1],[0,0]]),r);
const nine={rows:3,cols:3,values:Float64Array.from([0,1,2,3,4,5,6,7,8])};
assert.equal(statistics(nine,'ellipse',[[0,0],[1,1]]).count,9);
assert.equal(statistics(image,'rectangle',[[0,0],[.1,.1]]),null);
assert.equal(statistics(image,'rectangle',[[0,0],[0,1]]),null);
assert.equal(statistics(image,'ellipse',[[0,0],[1.1,1]]),null);
assert.equal(statistics({...image,values:Float64Array.from([1,2,NaN,4])},'rectangle',[[0,0],[1,1]]),null);
assert.equal(statistics({...image,rows:3},'rectangle',[[0,0],[1,1]]),null);
console.log('ROI pixel statistics tests OK');

{
const roiTest=require('node:test');
roiTest('reject missing first rectangle point',()=>assert.equal(statistics(image,'rectangle',[,[1,1]]),null));
roiTest('reject missing second rectangle point',()=>assert.equal(statistics(image,'rectangle',[[0,0],,]),null));
roiTest('reject missing ellipse points',()=>assert.equal(statistics(image,'ellipse',Array(2)),null));
roiTest('reject sparse first coordinate',()=>assert.equal(statistics(image,'rectangle',[[,0],[1,1]]),null));
roiTest('reject sparse second coordinate',()=>assert.equal(statistics(image,'ellipse',[[0,0],[1,,]]),null));
roiTest('reject nonfinite coordinate',()=>assert.equal(statistics(image,'rectangle',[[NaN,0],[1,1]]),null));
roiTest('reject null point',()=>assert.equal(statistics(image,'ellipse',[null,[1,1]]),null));
roiTest('valid rectangle preserved',()=>assert.equal(statistics(image,'rectangle',[[0,0],[1,1]]).mean,2.5));
roiTest('valid reversed rectangle preserved',()=>assert.equal(statistics(image,'rectangle',[[1,1],[0,0]]).count,4));
roiTest('valid ellipse preserved',()=>assert.equal(statistics(image,'ellipse',[[0,0],[1,1]]).count,4));
}
