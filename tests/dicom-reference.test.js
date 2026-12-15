const assert=require('node:assert/strict');
const {intersection,footprintIntersection,orientationLabels,planeName,imagePoint,nearestPlane,segmentDistance,projectPoint}=require('../apps/nextcloud_dicomplus/js/reference-lines.js');
const make=(orientation,position,spacing=[1,1],frame='1.2',study='1.3')=>({study,geometry:{orientation,position,spacing,frame,rows:100,cols:100}});
const axial=make([1,0,0,0,1,0],[0,0,20]);
const coronal=make([1,0,0,0,0,1],[0,10,0],[2,1]);
const sagittal=make([0,1,0,0,0,1],[30,0,0]);
assert.equal(planeName(axial.geometry),'Osiowa');
assert.equal(planeName(coronal.geometry),'Czołowa');
assert.equal(planeName(sagittal.geometry),'Strzałkowa');
assert.deepEqual(intersection(axial,coronal).line,[[0,10.5],[100,10.5]]);
assert.deepEqual(intersection(axial,sagittal).line,[[0,20.5],[100,20.5]]);
assert.deepEqual(intersection(sagittal,axial).line,[[30.5,0],[30.5,100]]);
const moved=make([1,0,0,0,1,0],[0,0,40]);
assert.deepEqual(intersection(moved,coronal).line,[[0,20.5],[100,20.5]]);
assert.equal(intersection(axial,moved).reason,'parallel');
assert.equal(intersection(axial,make([1,0,0,0,0,1],[0,0,1000])).reason,'outside');
assert.equal(intersection(axial,{...coronal,study:'9.9'}).reason,'frame');
assert.equal(intersection(axial,{...coronal,geometry:{...coronal.geometry,frame:'9.9'}}).reason,'frame');
assert.equal(intersection(axial,{...coronal,geometry:null}).reason,'geometry');
const oblique=make([Math.SQRT1_2,Math.SQRT1_2,0,0,0,1],[0,0,0]);
assert.deepEqual(intersection(axial,oblique).line,[[0,20.5],[100,20.5]]);
assert.equal(planeName(oblique.geometry),'Ukośna');
const p=imagePoint(coronal,0.505,0.105);
assert.deepEqual(p,[50,10,20]);
assert.equal(imagePoint(coronal,-0.1,0.5),null);
const slices=[axial,make([1,0,0,0,1,0],[0,0,30]),moved];
assert.deepEqual(nearestPlane(axial,[50,10,29],slices),{index:1,distance:1});
assert.equal(nearestPlane(axial,[0,0,41],slices),null);
assert.equal(nearestPlane(axial,[0,0,30],[axial,coronal]),null);
assert.equal(nearestPlane(axial,[0,0,30],[axial,{...moved,study:'9.9'}]),null);
assert.deepEqual(orientationLabels(axial.geometry),{left:'R',right:'L',top:'A',bottom:'P'});
assert.deepEqual(orientationLabels(coronal.geometry),{left:'R',right:'L',top:'I',bottom:'S'});
assert.deepEqual(orientationLabels(sagittal.geometry),{left:'A',right:'P',top:'I',bottom:'S'});
assert.deepEqual(orientationLabels(oblique.geometry),{left:'RA',right:'LP',top:'I',bottom:'S'});
assert.equal(orientationLabels(null),null);
const small=make([1,0,0,0,1,0],[10,0,20]);
small.geometry.cols=20;
assert.deepEqual(footprintIntersection(small,coronal).line,[[10,10.5],[30,10.5]]);
assert.deepEqual(footprintIntersection(axial,coronal).line,intersection(axial,coronal).line);
const remote=make([1,0,0,0,1,0],[1000,0,20]);
assert.equal(footprintIntersection(remote,coronal).reason,'footprint');
assert.equal(footprintIntersection(axial,moved).reason,'parallel');
assert.equal(footprintIntersection(axial,{...coronal,study:'9.9'}).reason,'frame');
console.log('DICOM reference geometry, orientation, footprint and navigation tests OK');

assert.equal(segmentDistance([5,4],[0,0],[10,0]),4);
assert.equal(segmentDistance([15,0],[0,0],[10,0]),5);
assert.equal(segmentDistance([3,4],[0,0],[0,0]),5);
assert.equal(segmentDistance([NaN,0],[0,0],[10,0]),Infinity);

const anchor={point:[50,10,20],study:axial.study,frame:axial.geometry.frame};
assert.deepEqual(projectPoint(anchor,coronal),{x:50.5,y:10.5,distance:0});
assert.deepEqual(projectPoint(anchor,moved),{x:50.5,y:10.5,distance:-20});
assert.equal(projectPoint({...anchor,frame:'9.9'},coronal),null);
assert.equal(projectPoint({...anchor,point:[10000,10,20]},coronal),null);
assert.equal(projectPoint(anchor,{...coronal,study:'9.9'}),null);

{
const sparseTest=require('node:test');
const broken=(field,value)=>({...axial,geometry:{...axial.geometry,[field]:value}});
sparseTest('orientation with missing component rejected',()=>assert.equal(orientationLabels(broken('orientation',[1,,0,0,1,0]).geometry),null));
sparseTest('position with missing component rejected',()=>assert.equal(orientationLabels(broken('position',[0,,20]).geometry),null));
sparseTest('spacing with missing component rejected',()=>assert.equal(orientationLabels(broken('spacing',[,1]).geometry),null));
sparseTest('plane name unknown for sparse orientation',()=>assert.equal(planeName(broken('orientation',[1,,0,0,1,0]).geometry),'Płaszczyzna nieustalona'));
sparseTest('intersection rejects sparse positions',()=>assert.equal(intersection(broken('position',[0,,20]),coronal).reason,'geometry'));
sparseTest('image point rejects sparse position',()=>assert.equal(imagePoint(broken('position',[0,,20]),0.5,0.5),null));
sparseTest('nearest plane rejects sparse point',()=>assert.equal(nearestPlane(axial,[0,,20],[axial]),null));
sparseTest('segment distance rejects sparse coordinates',()=>assert.equal(segmentDistance([,1],[0,0],[2,0]),Infinity));
sparseTest('valid geometry preserved',()=>assert.deepEqual(orientationLabels(axial.geometry),{left:'R',right:'L',top:'A',bottom:'P'}));
sparseTest('valid projection preserved',()=>assert.deepEqual(projectPoint({point:[50,10,20],study:axial.study,frame:axial.geometry.frame},coronal),{x:50.5,y:10.5,distance:0}));
}

{
const nearestTest=require('node:test');
const layer=z=>make([1,0,0,0,1,0],[0,0,z]);
nearestTest('large candidate list does not exceed call argument limit',()=>{const many=Array(150000).fill(axial);assert.deepEqual(nearestPlane(axial,[0,0,20],many),{index:0,distance:0});});
nearestTest('unsorted layers select original index',()=>assert.deepEqual(nearestPlane(axial,[0,0,31],[layer(40),layer(20),layer(30)]),{index:2,distance:1}));
nearestTest('ties preserve first candidate',()=>assert.deepEqual(nearestPlane(axial,[0,0,25],[layer(30),layer(20)]),{index:0,distance:5}));
nearestTest('outside lower range rejected',()=>assert.equal(nearestPlane(axial,[0,0,19],[layer(20),layer(30)]),null));
nearestTest('outside upper range rejected',()=>assert.equal(nearestPlane(axial,[0,0,31],[layer(20),layer(30)]),null));
nearestTest('boundary tolerance preserved',()=>assert.ok(nearestPlane(axial,[0,0,19.9995],[layer(20),layer(30)]).distance<0.001));
nearestTest('incompatible last layer rejected despite earlier match',()=>assert.equal(nearestPlane(axial,[0,0,20],[axial,coronal]),null));
nearestTest('empty stack rejected',()=>assert.equal(nearestPlane(axial,[0,0,20],[]),null));
nearestTest('sparse stack rejected',()=>assert.equal(nearestPlane(axial,[0,0,20],[axial,,layer(30)]),null));
nearestTest('reversed stack retains position',()=>assert.deepEqual(nearestPlane(axial,[0,0,20],[layer(40),layer(30),axial]),{index:2,distance:0}));
}
