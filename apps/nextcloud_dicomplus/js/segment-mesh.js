/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
const faces=[
[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],
[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],
[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],
[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],
[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]],
[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]]];
function surface(s,mask,maxFaces=500000){
 const dims=[s.nx,s.ny,s.nz],spacing=[s.dx,s.dy,s.dz],axes=[s.x,s.y,s.n];
 if(!dims.every(v=>Number.isSafeInteger(v)&&v>0)||dims.reduce((a,b)=>a*b,1)>16777216||!(mask instanceof Uint8Array)||mask.length!==s.nx*s.ny*s.nz||!spacing.every(v=>Number.isFinite(v)&&v>0)||![s.origin,...axes].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))||!Number.isInteger(maxFaces)||maxFaces<1||maxFaces>500000)throw Error('Invalid geometry');
 const dot=(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0);
 if(axes.some(a=>Math.abs(dot(a,a)-1)>1e-5)||Math.abs(dot(axes[0],axes[1]))>1e-5||Math.abs(dot(axes[0],axes[2]))>1e-5||Math.abs(dot(axes[1],axes[2]))>1e-5)throw Error('Invalid orientation');
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 if(dot(cross(axes[0],axes[1]),axes[2])<0.99999)throw Error('Invalid handedness');
 const at=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<s.nx&&y<s.ny&&z<s.nz&&mask[(z*s.ny+y)*s.nx+x]===1;
 for(const v of mask)if(v>1)throw Error('Invalid mask');
 function visit(emit){let count=0;for(let z=0;z<s.nz;z++)for(let y=0;y<s.ny;y++)for(let x=0;x<s.nx;x++)if(at(x,y,z))for(const [d,corners] of faces)if(!at(x+d[0],y+d[1],z+d[2])){if(++count>maxFaces)throw Error('Surface budget exceeded');if(emit)emit([x,y,z],corners,d);}return count;}
 const count=visit(),vertices=new Float32Array(count*18),normals=new Float32Array(count*6);let vi=0,ni=0;
 visit((p,corners,d)=>{const a=d.findIndex(v=>v!==0),normal=axes[a].map(v=>v*d[a]);for(const k of [0,1,2,0,2,3]){const c=corners[k];for(let j=0;j<3;j++)vertices[vi++]=s.origin[j]+axes.reduce((t,axis,i)=>t+axis[j]*(p[i]+c[i]-0.5)*spacing[i],0);}for(let k=0;k<2;k++)for(const v of normal)normals[ni++]=v;});
 return {vertices,normals,triangles:count*2};
}
function stl(mesh){
 const {vertices,normals,triangles}=mesh;
 if(!Number.isInteger(triangles)||triangles<0||triangles>1000000||!(vertices instanceof Float32Array)||!(normals instanceof Float32Array)||vertices.length!==triangles*9||normals.length!==triangles*3)throw Error('Invalid mesh');
 const buffer=new ArrayBuffer(84+50*triangles),view=new DataView(buffer);view.setUint32(80,triangles,true);
 for(let i=0;i<triangles;i++){let p=84+50*i;for(const values of [normals.subarray(i*3,i*3+3),vertices.subarray(i*9,i*9+9)])for(const v of values){if(!Number.isFinite(v))throw Error('Invalid coordinate');view.setFloat32(p,v,true);p+=4;}}
 return buffer;
}
const api={surface,stl};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSegmentMesh=api;
})(globalThis);
