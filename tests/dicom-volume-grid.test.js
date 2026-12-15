const assert=require('node:assert/strict');
const {specification,Builder,length,geometry,slice,project}=require('../apps/nextcloud_dicomplus/js/volume-grid.js');
const {intersection}=require('../apps/nextcloud_dicomplus/js/reference-lines.js');
const e=(i,z,extra={})=>({fileIndex:i,sop:'1.2.'+(i+1),study:'1.3',series:'1.4',modality:'CT',geometry:{orientation:[1,0,0,0,1,0],position:[10,20,z],spacing:[2,1],frame:'1.5',rows:2,cols:3,...extra}});
const entries=[e(2,34),e(0,30),e(1,32)],s=specification(entries);
assert.deepEqual(s.indices,[0,1,2]);assert.equal(s.dz,2);
assert.equal(length(s,'xy'),3);assert.equal(length(s,'xz'),2);assert.equal(length(s,'yz'),3);
const b=new Builder(s);
for(let z=0;z<3;z++)b.append(z,{rows:2,cols:3,modality:'CT',inverted:false,values:Float64Array.from({length:6},(_,i)=>z*100+Math.floor(i/3)*10+i%3)});
const v=b.finish(),ax=slice(v,'xy',1),co=slice(v,'xz',1),sa=slice(v,'yz',2);
assert.deepEqual([...ax.image.values],[100,101,102,110,111,112]);
assert.deepEqual([...co.image.values],[10,11,12,110,111,112,210,211,212]);
assert.deepEqual([...sa.image.values],[2,12,102,112,202,212]);
assert.deepEqual(co.geometry.position,[10,22,30]);assert.deepEqual(sa.geometry.spacing,[2,2]);
assert.deepEqual(intersection(ax,co).line,[[0,1.5],[3,1.5]]);
assert.throws(()=>specification([e(0,30),e(1,32),e(2,35)]));
assert.throws(()=>specification([e(0,30),e(1,32,{position:[11,20,32]}),e(2,34)]));
assert.throws(()=>specification([e(0,30),e(1,32,{frame:'9.9'}),e(2,34)]));
assert.throws(()=>specification([e(0,30),e(1,32,{orientation:[1,0,0,1,0,0]}),e(2,34)]));
assert.throws(()=>specification([e(0,30,{rows:4096,cols:4096}),e(1,32,{rows:4096,cols:4096}),e(2,34,{rows:4096,cols:4096})]));
assert.throws(()=>geometry(s,'xy',3));assert.throws(()=>new Builder(s).finish());
assert.throws(()=>new Builder(s).append(1,{rows:2,cols:3,modality:'CT',inverted:false,values:new Float64Array(6)}));
console.log('DICOM technical volume grid tests OK');

const mip=project(v,'xy',1,'mip',1),minip=project(v,'xy',1,'minip',1);
assert.deepEqual([...mip.image.values],[200,201,202,210,211,212]);assert.deepEqual([...minip.image.values],[0,1,2,10,11,12]);assert.deepEqual(mip.projection,{mode:'mip',first:0,last:2,count:3,centerSpan:4});
assert.deepEqual([...project(v,'xz',0,'mip',1).image.values],[10,11,12,110,111,112,210,211,212]);
assert.deepEqual([...project(v,'yz',1,'minip',1).image.values],[0,10,100,110,200,210]);
assert.equal(project(v,'xy',0,'mip',1).projection.count,2);assert.equal(project(v,'xy',0,'mip',1).projection.centerSpan,2);
assert.throws(()=>project(v,'xy',1,'mip',11));assert.throws(()=>project(v,'xy',1,'invalid',1));assert.throws(()=>project(v,'xy',3,'mip',1));

{
const test=require('node:test');
const spec={nx:2,ny:1,nz:3,indices:[0,1,2],modality:'CT'};
const image=(values,extra={})=>({cols:2,rows:1,modality:'CT',inverted:false,values:Float64Array.from(values),...extra});
function state(b){return [b.cursor,b.min,b.max,b.inverted,Array.from(b.values)];}
for(const bad of [NaN,Infinity,-Infinity])test('rejected layer is atomic '+bad,()=>{const b=new Builder(spec);const before=state(b);assert.throws(()=>b.append(0,image([999,bad])));assert.deepEqual(state(b),before);});
test('rejected later layer preserves prior min',()=>{const b=new Builder(spec);b.append(0,image([4,8]));const before=state(b);assert.throws(()=>b.append(1,image([-999,NaN])));assert.deepEqual(state(b),before);});
test('rejected later layer preserves prior max',()=>{const b=new Builder(spec);b.append(0,image([4,8]));const before=state(b);assert.throws(()=>b.append(1,image([999,NaN])));assert.deepEqual(state(b),before);});
test('retry after rejection uses only accepted values',()=>{const b=new Builder(spec);assert.throws(()=>b.append(0,image([999,NaN])));b.append(0,image([1,2]));b.append(1,image([3,4]));b.append(2,image([5,6]));const v=b.finish();assert.deepEqual(Array.from(v.values),[1,2,3,4,5,6]);assert.equal(v.center,3.5);assert.equal(v.width,6);});
test('wrong index leaves state unchanged',()=>{const b=new Builder(spec);const before=state(b);assert.throws(()=>b.append(1,image([2,4])));assert.deepEqual(state(b),before);});
test('inversion mismatch leaves state unchanged',()=>{const b=new Builder(spec);b.append(0,image([1,2]));const before=state(b);assert.throws(()=>b.append(1,image([3,4],{inverted:true})));assert.deepEqual(state(b),before);});
test('incomplete volume remains rejected',()=>{const b=new Builder(spec);b.append(0,image([1,2]));assert.throws(()=>b.finish());});
test('ordinary accepted layers retain extrema',()=>{const b=new Builder(spec);b.append(0,image([-1,1]));b.append(1,image([2,4]));b.append(2,image([0,5]));const v=b.finish();assert.equal(v.center,2);assert.equal(v.width,7);});
}

{
const test=require('node:test');
const validEntries=()=>[e(0,30),e(1,32),e(2,34)];
for(const [field,broken] of [['position',[10,,32]],['spacing',[,1]],['orientation',[1,0,,0,1,0]]]){
 test('reject incomplete '+field,()=>assert.throws(()=>specification([e(0,30),e(1,32,{[field]:broken}),e(2,34)]),/prawidłowej geometrii/));
}
test('reject sparse first entry',()=>assert.throws(()=>specification([,e(1,32),e(2,34)]),/prawidłowej geometrii/));
test('reject sparse middle entry',()=>assert.throws(()=>specification([e(0,30),,e(2,34)]),/prawidłowej geometrii/));
test('reject sparse last entry',()=>assert.throws(()=>specification([e(0,30),e(1,32),,]),/prawidłowej geometrii/));
test('reject explicit undefined',()=>assert.throws(()=>specification([e(0,30),undefined,e(2,34)]),/prawidłowej geometrii/));
test('reject null entry',()=>assert.throws(()=>specification([e(0,30),null,e(2,34)]),/prawidłowej geometrii/));
test('dense geometry keeps original indices',()=>assert.deepEqual(specification(validEntries()).indices,[0,1,2]));
test('dense geometry keeps spacing',()=>assert.equal(specification(validEntries()).dz,2));
}

{
 const test=require('node:test');
 for(const axis of ['xy','xz','yz'])test('synthetic full slab preserves central geometry '+axis,()=>{
  const count=length(s,axis);
  for(let i=0;i<count;i++){
   const lo=project(v,axis,i,'minip',10),hi=project(v,axis,i,'mip',10);
   assert.deepEqual(lo.geometry,geometry(s,axis,i));
   assert.deepEqual(hi.geometry,lo.geometry);
   assert.equal(lo.projection.count,count);
   assert.equal(hi.projection.first,0);
   assert.equal(hi.projection.last,count-1);
   const center=slice(v,axis,i);
   for(let p=0;p<center.image.values.length;p++){
    assert.ok(lo.image.values[p]<=center.image.values[p]);
    assert.ok(center.image.values[p]<=hi.image.values[p]);
   }
  }
 });
}
