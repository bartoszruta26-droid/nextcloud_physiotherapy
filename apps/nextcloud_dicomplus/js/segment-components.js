/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function components(mask,spec,minVoxels=1){
 const {nx,ny,nz}=spec,n=nx*ny*nz;
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||n>16777216||!(mask instanceof Uint8Array)||mask.length!==n||mask.some(v=>v>1)||!Number.isSafeInteger(minVoxels)||minVoxels<1)throw Error('Invalid component parameters');
 const seen=new Uint8Array(n),out=new Uint8Array(n),queue=new Uint32Array(n);
 let total=0,retained=0,largest=0;
 for(let i=0;i<n;i++){
 if(!mask[i]||seen[i])continue;
 let head=0,tail=1;queue[0]=i;seen[i]=1;
 while(head<tail){
 const p=queue[head++],x=p%nx,y=Math.floor(p/nx)%ny,z=Math.floor(p/(nx*ny));
 function add(q){if(mask[q]&&!seen[q]){seen[q]=1;queue[tail++]=q;}}
 if(x>0)add(p-1);if(x+1<nx)add(p+1);if(y>0)add(p-nx);if(y+1<ny)add(p+nx);if(z>0)add(p-nx*ny);if(z+1<nz)add(p+nx*ny);
 }
 total++;largest=Math.max(largest,tail);
 if(tail>=minVoxels){retained++;for(let j=0;j<tail;j++)out[queue[j]]=1;}
 }
 return {mask:out,total,retained,largest};
}
const api={components};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomComponents=api;
})(globalThis);
