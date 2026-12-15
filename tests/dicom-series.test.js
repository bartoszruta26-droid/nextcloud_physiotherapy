const assert=require('node:assert/strict');
const {entry,group,vector,spatialOrder}=require('../apps/nextcloud_dicomplus/js/series-index.js');
const make=(study,series,sop,number,index)=>entry({string:k=>({x0020000d:study,x0020000e:series,x00080018:sop,x00200013:number,x00080060:'CT'})[k]},index);
const a=make('1.2','1.2.1','1.2.1.1','2',0),b=make('1.2','1.2.1','1.2.1.2','1',1),c=make('1.3','1.3.1','1.3.1.1',undefined,2);
const result=group([a,b,c,a]);
assert.equal(result.groups.length,2);assert.equal(result.duplicates,1);
assert.deepEqual(result.groups[0].items,[1,0]);assert.equal(result.groups[0].ordered,true);
assert.equal(result.groups[1].studyNumber,2);assert.equal(result.groups[1].ordered,false);
assert.deepEqual(group([a,{...b,instance:2}]).groups[0].items,[0,1]);
assert.throws(()=>make('bad','1.2','1.2.1','1',0));
assert.throws(()=>make('1.2','1.3',undefined,'1',0));
assert.equal(make('1.2','1.3','1.4','not numeric',0).instance,null);
const geo=(index,z,overrides={})=>{
 const tags={x0020000d:'2.1',x0020000e:'2.2',x00080018:'2.3.'+(index+1),x00200013:String(100-index),x00080060:'CT',x00200037:'1\\0\\0\\0\\1\\0',x00200032:'0\\0\\'+z,x00280030:'0.5\\0.5',x00200052:'2.4',...overrides};
 return entry({string:k=>tags[k],uint16:k=>k==='x00280010'?512:256},index);
};
assert.deepEqual(vector('1\\-2.5\\3e1',3),[1,-2.5,30]);
assert.equal(vector('1\\\\3',3),null);
const slices=[geo(0,4),geo(1,0),geo(2,2)];
const orderedGeometry=group(slices).groups[0];
assert.equal(orderedGeometry.sortMethod,'position');
assert.deepEqual(orderedGeometry.items,[1,2,0]);
assert.deepEqual(orderedGeometry.geometry,{uniform:true,aligned:true,medianGap:2});
assert.equal(group([geo(0,0),geo(1,2),geo(2,7)]).groups[0].geometry.uniform,false);
assert.equal(group([geo(0,0),geo(1,2,{x00200032:'1\\0\\2'})]).groups[0].geometry.aligned,false);
assert.equal(group([geo(0,0),geo(1,0)]).groups[0].sortMethod,'instance');
assert.equal(group([geo(0,0),geo(1,2,{x00200052:'3.4'})]).groups[0].geometry,null);
assert.equal(group([geo(0,0),geo(1,2,{x00200037:'1\\0\\0\\1\\0\\0'})]).groups[0].geometry,null);
assert.equal(group([geo(0,0),geo(1,2,{x00280030:'0.5\\0.6'})]).groups[0].geometry,null);
assert.equal(group([geo(0,0),geo(1,2,{x00280008:'2'})]).groups[0].geometry,null);
assert.equal(spatialOrder([geo(0,0)]),null);
console.log('DICOM series index and spatial order tests OK');

const {geometry}=require('../apps/nextcloud_dicomplus/js/series-index.js');
const animal={string:k=>k==='x00102210'?'QUADRUPED':undefined};
assert.equal(geometry(animal),null);

{
const nodeTest=require('node:test');
function fixture(index,z,patch={}){return {study:'1.2',series:'1.3',sop:'1.4.'+(index+1),fileIndex:index,instance:index,modality:'CT',geometry:{orientation:[1,0,0,0,1,0],position:[0,0,z],spacing:[1,1],frame:'1.5',rows:2,cols:2},...patch};}
const first=fixture(0,0),second=fixture(1,2);
for(const [name,items] of [
 ['mixed study',[first,{...second,study:'9.1'}]],['mixed series',[first,{...second,series:'9.2'}]],['mixed modality',[first,{...second,modality:'MR'}]],['duplicate file index',[first,{...second,fileIndex:0}]],['sparse list',[first,,second]],['missing vector',[first,{...second,geometry:{...second.geometry,position:null}}]],['sparse position',[first,{...second,geometry:{...second.geometry,position:[0,,2]}}]],['nonpositive spacing',[{...first,geometry:{...first.geometry,spacing:[0,1]}},{...second,geometry:{...second.geometry,spacing:[0,1]}}]]
])nodeTest('spatial ordering rejects '+name,()=>assert.equal(spatialOrder(items),null));
nodeTest('valid series still sorted',()=>assert.deepEqual(spatialOrder([second,first]),{items:[0,1],uniform:true,aligned:true,medianGap:2}));
nodeTest('group fallback remains separate',()=>assert.equal(group([first,{...second,series:'9.2'}]).groups.length,2));
}
