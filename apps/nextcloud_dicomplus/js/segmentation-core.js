/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
const MAX=16777216;
function validate(volume){
 const s=volume.spec;
 if(!s||![s.nx,s.ny,s.nz].every(n=>Number.isSafeInteger(n)&&n>0)||s.nx*s.ny*s.nz>MAX||!(volume.values instanceof Float64Array)||volume.values.length!==s.nx*s.ny*s.nz||![s.dx,s.dy,s.dz].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid volume');
 return s;
}
function threshold(volume,min,max,seed=null){
 const s=validate(volume),n=volume.values.length;
 if(!Number.isFinite(min)||!Number.isFinite(max)||min>max)throw Error('Invalid threshold');
 const mask=new Uint8Array(n);
 const eligible=i=>Number.isFinite(volume.values[i])&&volume.values[i]>=min&&volume.values[i]<=max;
 if(seed===null){for(let i=0;i<n;i++)if(eligible(i))mask[i]=1;return mask;}
 if(!Array.isArray(seed)||seed.length!==3||!seed.every((v,i)=>Number.isInteger(v)&&v>=0&&v<[s.nx,s.ny,s.nz][i]))throw Error('Invalid seed');
 const start=(seed[2]*s.ny+seed[1])*s.nx+seed[0];
 if(!eligible(start))return mask;
 const queue=new Uint32Array(n),stride=s.nx*s.ny;let head=0,tail=0;
 const push=i=>{if(!mask[i]&&eligible(i)){mask[i]=1;queue[tail++]=i;}};
 push(start);
 while(head<tail){
  const i=queue[head++],x=i%s.nx,y=Math.floor(i/s.nx)%s.ny,z=Math.floor(i/stride);
  if(x>0)push(i-1);if(x+1<s.nx)push(i+1);
  if(y>0)push(i-s.nx);if(y+1<s.ny)push(i+s.nx);
  if(z>0)push(i-stride);if(z+1<s.nz)push(i+stride);
 }
 return mask;
}
function statistics(volume,mask){
 const s=validate(volume);
 if(!(mask instanceof Uint8Array)||mask.length!==volume.values.length)throw Error('Invalid mask');
 let count=0,mean=0,min=Infinity,max=-Infinity;
 for(let i=0;i<mask.length;i++){
  if(mask[i]>1)throw Error('Invalid binary mask');
  if(!mask[i])continue;
  const v=volume.values[i];if(!Number.isFinite(v))throw Error('Invalid voxel');
  count++;mean+=(v-mean)/count;min=Math.min(min,v);max=Math.max(max,v);
 }
 return {count,volumeMm3:count*s.dx*s.dy*s.dz,mean:count?mean:null,min:count?min:null,max:count?max:null};
}
const api={threshold,statistics};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSegmentation=api;
})(globalThis);
