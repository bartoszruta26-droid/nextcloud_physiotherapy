/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function encode(mesh){
 const {vertices,normals,triangles}=mesh;
 if(!Number.isInteger(triangles)||triangles<1||triangles>1000000||!(vertices instanceof Float32Array)||!(normals instanceof Float32Array)||vertices.length!==triangles*9||normals.length!==triangles*3)throw Error('Invalid mesh');
 const size=vertices.byteLength,bin=new ArrayBuffer(size*2),view=new DataView(bin),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 // DICOM LPS millimetres to right-handed glTF metres: (-L,S,P).
 const transform=(x,y,z)=>[-x,z,y];
 for(let i=0;i<vertices.length;i+=3){
  const p=transform(vertices[i],vertices[i+1],vertices[i+2]).map(v=>Math.fround(v/1000));
  const n=transform(...normals.subarray(Math.floor(i/9)*3,Math.floor(i/9)*3+3));
  if(!p.every(Number.isFinite)||!n.every(Number.isFinite)||Math.abs(Math.hypot(...n)-1)>1e-4)throw Error('Invalid coordinate or normal');
  for(let j=0;j<3;j++){min[j]=Math.min(min[j],p[j]);max[j]=Math.max(max[j],p[j]);view.setFloat32((i+j)*4,p[j],true);view.setFloat32(size+(i+j)*4,n[j],true);}
 }
 const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},mode:4}]}],buffers:[{byteLength:bin.byteLength}],bufferViews:[{buffer:0,byteOffset:0,byteLength:size,target:34962},{buffer:0,byteOffset:size,byteLength:size,target:34962}],accessors:[{bufferView:0,componentType:5126,count:triangles*3,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:triangles*3,type:'VEC3'}]};
 const json=new TextEncoder().encode(JSON.stringify(doc)),padded=Math.ceil(json.length/4)*4,total=28+padded+bin.byteLength,out=new ArrayBuffer(total),dv=new DataView(out),bytes=new Uint8Array(out);
 dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,padded,true);dv.setUint32(16,0x4e4f534a,true);bytes.fill(32,20,20+padded);bytes.set(json,20);dv.setUint32(20+padded,bin.byteLength,true);dv.setUint32(24+padded,0x004e4942,true);bytes.set(new Uint8Array(bin),28+padded);return out;
}
const api={encode};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSegmentGlb=api;
})(globalThis);
