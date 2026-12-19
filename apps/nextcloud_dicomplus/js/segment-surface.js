/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function extract(mask,{nx,ny,nz,dx,dy,dz,origin,x,y,n},maxTriangles=1000000){
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||nx*ny*nz>16777216||!(mask instanceof Uint8Array)||mask.length!==nx*ny*nz||![dx,dy,dz].every(v=>Number.isFinite(v)&&v>0&&v<=1000)||![origin,x,y,n].every(vec)||![x,y,n].every(v=>Math.abs(dot(v,v)-1)<1e-5)||Math.abs(dot(x,y))>1e-5||dot(cross(x,y),n)<0.99999||!Number.isInteger(maxTriangles)||maxTriangles<1||maxTriangles>2000000)throw Error('Invalid geometry or budget');
 const faces=[
 [[-1,0,0],[0,0,0],[0,0,1],[0,1,1],[0,1,0]],
 [[1,0,0],[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
 [[0,-1,0],[0,0,0],[1,0,0],[1,0,1],[0,0,1]],
 [[0,1,0],[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
 [[0,0,-1],[0,0,0],[0,1,0],[1,1,0],[1,0,0]],
 [[0,0,1],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]];
 const at=(a,b,c)=>a>=0&&b>=0&&c>=0&&a<nx&&b<ny&&c<nz&&mask[(c*ny+b)*nx+a]===1;
 for(const v of mask)if(v>1)throw Error('Invalid mask');
 function scan(emit){let count=0;
 for(let c=0;c<nz;c++)for(let b=0;b<ny;b++)for(let a=0;a<nx;a++)if(at(a,b,c))for(const [d,...q] of faces){
 if(at(a+d[0],b+d[1],c+d[2]))continue;
 count+=2;if(count>maxTriangles)throw Error('Triangle budget exceeded');
 if(emit)emit(a,b,c,q);
 }return count;}
 const triangles=scan(null),positions=new Float32Array(triangles*9);let k=0;
 scan((a,b,c,q)=>{for(const j of [0,1,2,0,2,3]){const p=q[j];for(let i=0;i<3;i++){const v=origin[i]+(a+p[0]-.5)*dx*x[i]+(b+p[1]-.5)*dy*y[i]+(c+p[2]-.5)*dz*n[i];if(!Number.isFinite(Math.fround(v)))throw Error('Coordinate overflow');positions[k++]=v;}}});
 return {positions,triangles,units:'mm'};
}
function stl(mesh){
 const p=mesh.positions,t=mesh.triangles;
 if(!(p instanceof Float32Array)||!Number.isInteger(t)||t<0||t>2000000||p.length!==t*9||!p.every(Number.isFinite))throw Error('Invalid mesh');
 const buffer=new ArrayBuffer(84+t*50),view=new DataView(buffer);view.setUint32(80,t,true);
 for(let i=0;i<t;i++){const a=i*9,o=84+i*50,u=[p[a+3]-p[a],p[a+4]-p[a+1],p[a+5]-p[a+2]],v=[p[a+6]-p[a],p[a+7]-p[a+1],p[a+8]-p[a+2]],normal=cross(u,v),length=Math.hypot(...normal);if(!length)throw Error('Degenerate triangle');for(let j=0;j<3;j++)view.setFloat32(o+j*4,normal[j]/length,true);for(let j=0;j<9;j++)view.setFloat32(o+12+j*4,p[a+j],true);}
 return buffer;
}
const api={extract,stl};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSurface=api;
})(globalThis);
