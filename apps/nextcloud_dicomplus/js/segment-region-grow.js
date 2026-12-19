/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function grow({nx,ny,nz,values,seed,low,high,connectivity=6,maxVoxels=1000000,allowed=null}){
 const dims=[nx,ny,nz],n=nx*ny*nz;
 if(!dims.every(v=>Number.isSafeInteger(v)&&v>0)||n>16777216||!(values instanceof Float32Array||values instanceof Int16Array||values instanceof Uint16Array)||values.length!==n||!Array.isArray(seed)||seed.length!==3||!seed.every((v,i)=>Number.isInteger(v)&&v>=0&&v<dims[i])||!Number.isFinite(low)||!Number.isFinite(high)||low>high||![6,18,26].includes(connectivity)||!Number.isInteger(maxVoxels)||maxVoxels<1||maxVoxels>16777216||!(allowed===null||allowed instanceof Uint8Array&&allowed.length===n))throw Error('Invalid region parameters');
 const mask=new Uint8Array(n),queue=new Uint32Array(Math.min(n,maxVoxels)),offsets=[];
 for(let z=-1;z<=1;z++)for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const k=Math.abs(x)+Math.abs(y)+Math.abs(z);if(k&&k<=(connectivity===6?1:connectivity===18?2:3))offsets.push([x,y,z]);}
 const eligible=i=>Number.isFinite(values[i])&&values[i]>=low&&values[i]<=high&&(!allowed||allowed[i]===1);
 const first=(seed[2]*ny+seed[1])*nx+seed[0];if(!eligible(first))return {mask,count:0};
 let head=0,tail=1;queue[0]=first;mask[first]=1;
 while(head<tail){
  const i=queue[head++],x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/(nx*ny));
  for(const [a,b,c] of offsets){const X=x+a,Y=y+b,Z=z+c;if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;
   const j=(Z*ny+Y)*nx+X;if(mask[j]||!eligible(j))continue;
   if(tail>=queue.length)throw Error('Region exceeds voxel budget');
   mask[j]=1;queue[tail++]=j;
  }
 }
 return {mask,count:tail};
}
const api={grow};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomRegionGrow=api;
})(globalThis);
