const assert=require('node:assert/strict');
const {calculate,addPoint}=require('../apps/nextcloud_dicomplus/js/measurements.js');
const view={modality:'CT',geometry:{orientation:[1,0,0,0,1,0],position:[0,0,0],spacing:[2,1],rows:100,cols:100,frame:'1.2'}};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
near(calculate(view,'distance',[[0.1,0.1],[0.4,0.3]]).value,50);
near(calculate(view,'angle',[[0.1,0.3],[0.1,0.1],[0.4,0.1]]).value,90);
assert.equal(calculate(view,'angle',[[0.1,0.1],[0.1,0.1],[0.4,0.1]]),null);
assert.equal(calculate(view,'distance',[[0.1,0.1],[2,0.3]]),null);
assert.equal(calculate({...view,modality:'CR'},'distance',[[0.1,0.1],[0.4,0.3]]),null);
assert.equal(calculate({...view,geometry:{...view.geometry,spacing:[0,1]}},'distance',[[0,0],[1,1]]),null);
let m=addPoint(null,'distance',[0,0]);m=addPoint(m,'distance',[1,1]);assert.equal(m.points.length,2);m=addPoint(m,'distance',[0.5,0.5]);assert.deepEqual(m.points,[[0.5,0.5]]);
assert.equal(addPoint(m,'angle',[NaN,0]),null);
console.log('DICOM technical measurement geometry tests OK');

const roi=calculate(view,'rectangle',[[0.1,0.1],[0.4,0.3]]);near(roi.width,30);near(roi.height,40);near(roi.value,1200);assert.equal(roi.unit,'mm²');
near(calculate(view,'ellipse',[[0.4,0.3],[0.1,0.1]]).value,300*Math.PI);
assert.equal(calculate(view,'rectangle',[[0.1,0.1],[0.1,0.3]]),null);
assert.equal(calculate(view,'ellipse',[[0,0],[1.1,1]]),null);
assert.equal(calculate({...view,modality:'CR'},'rectangle',[[0,0],[1,1]]),null);
let rect=addPoint(null,'rectangle',[0.1,0.1]);rect=addPoint(rect,'rectangle',[0.4,0.3]);assert.equal(rect.points.length,2);assert.equal(addPoint(rect,'rectangle',[0.5,0.5]).points.length,1);
assert.equal(addPoint(rect,'ellipse',[0.5,0.5]).points.length,1);

{
const pointTest=require('node:test');
pointTest('reject sparse distance points',()=>assert.equal(calculate(view,'distance',[[0,0],,]),null));
pointTest('reject sparse angle points',()=>assert.equal(calculate(view,'angle',[[0,0],,[1,1]]),null));
pointTest('reject sparse rectangle points',()=>assert.equal(calculate(view,'rectangle',[,[1,1]]),null));
pointTest('reject sparse ellipse points',()=>assert.equal(calculate(view,'ellipse',[[0,0],,]),null));
pointTest('reject sparse coordinate pair',()=>assert.equal(addPoint(null,'distance',[,1]),null));
pointTest('reject empty coordinate pair',()=>assert.equal(addPoint(null,'distance',Array(2)),null));
pointTest('discard malformed previous state',()=>assert.deepEqual(addPoint({mode:'distance',points:null},'distance',[0,0]),{mode:'distance',points:[[0,0]]}));
pointTest('discard malformed previous coordinate',()=>assert.deepEqual(addPoint({mode:'angle',points:[[0,0],[,1]]},'angle',[0.5,0.5]),{mode:'angle',points:[[0.5,0.5]]}));
pointTest('valid distance unchanged',()=>assert.equal(calculate(view,'distance',[[0.1,0.1],[0.4,0.3]]).value,50));
pointTest('append valid point without changing previous',()=>{const p={mode:'angle',points:[[0,0]]};assert.deepEqual(addPoint(p,'angle',[1,1]).points,[[0,0],[1,1]]);assert.deepEqual(p.points,[[0,0]]);});
}
