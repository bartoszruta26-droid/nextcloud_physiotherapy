/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 // Technical orthogonal reslice only. No clinical validation or interpolation.
 const MAX_VOXELS=16777216,MAX_PLANE=4194304;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const sub=(a,b)=>a.map((v,i)=>v-b[i]);
 const add=(a,b,t)=>a.map((v,i)=>v+b[i]*t);
 const norm=a=>Math.hypot(...a);
 const unit=a=>a.map(v=>v/norm(a));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const near=(a,b,t)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=t);
 const vector=(v,n)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>Number.isFinite(x)&&Math.abs(x)<=1e7);
 function valid(g){
  return g&&vector(g.orientation,6)&&vector(g.position,3)&&vector(g.spacing,2)&&g.spacing.every(v=>v>0)&&Number.isInteger(g.rows)&&g.rows>0&&Number.isInteger(g.cols)&&g.cols>0&&typeof g.frame==='string'&&g.frame&&Math.abs(norm(g.orientation.slice(0,3))-1)<1e-5&&Math.abs(norm(g.orientation.slice(3))-1)<1e-5&&Math.abs(dot(g.orientation.slice(0,3),g.orientation.slice(3)))<1e-5;
 }
 function specification(entries){
  if(!Array.isArray(entries)||entries.length<3||entries.length>100||Array.from(entries).some(e=>!e||!valid(e.geometry)))throw Error('Wymagane 3–100 warstw o prawidłowej geometrii');
  const first=entries[0],g=first.geometry;
  if(!['CT','MR'].includes(first.modality)||!first.study||!first.series)throw Error('Wymagana pojedyncza seria CT lub MR');
  if(new Set(entries.map(e=>e.fileIndex)).size!==entries.length||new Set(entries.map(e=>e.sop)).size!==entries.length)throw Error('Powtórzone obrazy');
  if(entries.some(e=>e.study!==first.study||e.series!==first.series||e.modality!==first.modality||e.geometry.frame!==g.frame||e.geometry.rows!==g.rows||e.geometry.cols!==g.cols||!near(e.geometry.spacing,g.spacing,1e-5)||!near(e.geometry.orientation,g.orientation,1e-5)))throw Error('Niezgodne warstwy');
  const x=unit(g.orientation.slice(0,3)),y0=unit(g.orientation.slice(3)),n=unit(cross(x,y0)),y=unit(cross(n,x));
  const order=[...entries].sort((a,b)=>dot(a.geometry.position,n)-dot(b.geometry.position,n));
  const origin=order[0].geometry.position.slice(),nz=order.length,ny=g.rows,nx=g.cols,dy=g.spacing[0],dx=g.spacing[1];
  const dz=dot(sub(order[nz-1].geometry.position,origin),n)/(nz-1);
  if(!Number.isFinite(dz)||dz<=0.01||dz>1000)throw Error('Nieprawidłowy odstęp warstw');
  const tolerance=Math.min(0.05,Math.min(dx,dy,dz)*0.05);
  for(let i=0;i<nz;i++){
   const delta=sub(order[i].geometry.position,add(origin,n,i*dz));
   if(norm(delta)>tolerance)throw Error('Nieregularna lub przesunięta siatka warstw');
  }
  if(nx*ny*nz>MAX_VOXELS||Math.max(nx*ny,nx*nz,ny*nz)>MAX_PLANE)throw Error('Przekroczono limit pamięci rekonstrukcji');
  return {nx,ny,nz,dx,dy,dz,x,y,n,origin,study:first.study,series:first.series,frame:g.frame,modality:first.modality,indices:order.map(e=>e.fileIndex)};
 }
 class Builder{
  constructor(spec){this.spec=spec;this.values=new Float64Array(spec.nx*spec.ny*spec.nz);this.cursor=0;this.min=Infinity;this.max=-Infinity;this.inverted=null;}
  append(fileIndex,image){
   const s=this.spec;
   if(this.cursor>=s.nz||s.indices[this.cursor]!==fileIndex||image.cols!==s.nx||image.rows!==s.ny||image.modality!==s.modality||!(image.values instanceof Float64Array)||image.values.length!==s.nx*s.ny||typeof image.inverted!=='boolean'||(this.inverted!==null&&this.inverted!==image.inverted))throw Error('Niezgodne dane pikseli');
   let min=this.min,max=this.max;
   for(const v of image.values){if(!Number.isFinite(v))throw Error('Nieprawidłowy piksel');min=Math.min(min,v);max=Math.max(max,v);}
   this.values.set(image.values,this.cursor*s.nx*s.ny);this.min=min;this.max=max;this.inverted=image.inverted;this.cursor++;
  }
  finish(){
   if(this.cursor!==this.spec.nz)throw Error('Niekompletny wolumen');
   return {spec:this.spec,values:this.values,inverted:this.inverted,center:(this.min+this.max)/2,width:Math.max(1,this.max-this.min+1)};
  }
 }
 function length(s,axis){if(axis==='xy')return s.nz;if(axis==='xz')return s.ny;if(axis==='yz')return s.nx;throw Error('Invalid axis');}
 function geometry(s,axis,index){
  if(!Number.isInteger(index)||index<0||index>=length(s,axis))throw Error('Invalid slice');
  let rows,cols,orientation,spacing,position;
  if(axis==='xy'){rows=s.ny;cols=s.nx;orientation=[...s.x,...s.y];spacing=[s.dy,s.dx];position=add(s.origin,s.n,index*s.dz);}
  else if(axis==='xz'){rows=s.nz;cols=s.nx;orientation=[...s.x,...s.n];spacing=[s.dz,s.dx];position=add(s.origin,s.y,index*s.dy);}
  else{rows=s.nz;cols=s.ny;orientation=[...s.y,...s.n];spacing=[s.dz,s.dy];position=add(s.origin,s.x,index*s.dx);}
  return {rows,cols,orientation,spacing,position,frame:s.frame};
 }
 function slice(volume,axis,index){
  const s=volume.spec,g=geometry(s,axis,index),values=new Float64Array(g.rows*g.cols);
  const at=(x,y,z)=>volume.values[(z*s.ny+y)*s.nx+x];
  for(let r=0;r<g.rows;r++)for(let c=0;c<g.cols;c++){
   values[r*g.cols+c]=axis==='xy'?at(c,r,index):axis==='xz'?at(c,index,r):at(index,c,r);
  }
  return {geometry:g,study:s.study,image:{rows:g.rows,cols:g.cols,values,inverted:volume.inverted,center:volume.center,width:volume.width,modality:s.modality}};
 }
 // Technical discrete slab projection. Geometry describes only the central plane,
 // not the depth of the displayed extrema.
 function project(volume,axis,index,mode,radius){
  if(!['mip','minip'].includes(mode)||!Number.isInteger(radius)||radius<1||radius>10)throw Error('Invalid projection parameters');
  const s=volume.spec,g=geometry(s,axis,index),n=length(s,axis);
  if(!(volume.values instanceof Float64Array)||volume.values.length!==s.nx*s.ny*s.nz||s.nx*s.ny*s.nz>MAX_VOXELS)throw Error('Invalid volume');
  const first=Math.max(0,index-radius),last=Math.min(n-1,index+radius);
  const values=new Float64Array(g.rows*g.cols);
  const at=(x,y,z)=>volume.values[(z*s.ny+y)*s.nx+x];
  for(let r=0;r<g.rows;r++)for(let c=0;c<g.cols;c++){
   let best=mode==='mip'?-Infinity:Infinity;
   for(let k=first;k<=last;k++){
    const v=axis==='xy'?at(c,r,k):axis==='xz'?at(c,k,r):at(k,c,r);
    if(!Number.isFinite(v))throw Error('Invalid voxel');
    best=mode==='mip'?Math.max(best,v):Math.min(best,v);
   }
   values[r*g.cols+c]=best;
  }
  const spacing=axis==='xy'?s.dz:axis==='xz'?s.dy:s.dx;
  return {geometry:g,study:s.study,projection:{mode,first,last,count:last-first+1,centerSpan:(last-first)*spacing},image:{rows:g.rows,cols:g.cols,values,inverted:volume.inverted,center:volume.center,width:volume.width,modality:s.modality}};
 }
 // Patient-coordinate oblique reslice with trilinear interpolation.
 function oblique(volume,plane){
  const s=volume.spec,{position,u,v,rows,cols,spacing}=plane;
  if(!vector(position,3)||!vector(u,3)||!vector(v,3)||!vector(spacing,2)||spacing.some(a=>a<=0)||Math.abs(norm(u)-1)>1e-5||Math.abs(norm(v)-1)>1e-5||Math.abs(dot(u,v))>1e-5||!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||rows*cols>MAX_PLANE)throw Error('Invalid oblique plane');
  if(!(volume.values instanceof Float64Array)||volume.values.length!==s.nx*s.ny*s.nz||volume.values.length>MAX_VOXELS)throw Error('Invalid volume');
  const values=new Float64Array(rows*cols),mask=new Uint8Array(rows*cols);
  const at=(x,y,z)=>volume.values[(z*s.ny+y)*s.nx+x];
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
   const p=sub(add(add(position,u,c*spacing[1]),v,r*spacing[0]),s.origin);
   const coords=[dot(p,s.x)/s.dx,dot(p,s.y)/s.dy,dot(p,s.n)/s.dz],dims=[s.nx,s.ny,s.nz];
   if(coords.some((a,i)=>!Number.isFinite(a)||a< -1e-7||a>dims[i]-1+1e-7))continue;
   const q=coords.map((a,i)=>Math.max(0,Math.min(dims[i]-1,a))),lo=q.map(Math.floor),hi=lo.map((a,i)=>Math.min(a+1,dims[i]-1)),f=q.map((a,i)=>a-lo[i]);
   let sum=0;
   for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    const a=at(x?hi[0]:lo[0],y?hi[1]:lo[1],z?hi[2]:lo[2]);
    if(!Number.isFinite(a))throw Error('Invalid voxel');
    sum+=a*(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);
   }
   values[r*cols+c]=sum;mask[r*cols+c]=1;
  }
  return {geometry:{rows,cols,orientation:[...u,...v],spacing:[...spacing],position:[...position],frame:s.frame},study:s.study,mask,image:{rows,cols,values,inverted:volume.inverted,center:volume.center,width:volume.width,modality:s.modality}};
 }
 const api={oblique,specification,Builder,length,geometry,slice,project};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomVolume=api;
})(globalThis);
