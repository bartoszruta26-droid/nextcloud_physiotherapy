/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function refine(mask,spec,operation,radius=1){
 const {nx,ny,nz,dx,dy,dz}=spec;
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||nx*ny*nz>16777216||!(mask instanceof Uint8Array)||mask.length!==nx*ny*nz||mask.some(v=>v>1)||![dx,dy,dz,radius].every(v=>Number.isFinite(v)&&v>0)||!['open','close','erode','dilate'].includes(operation))throw Error('Invalid morphology parameters');
 const limits=[dx,dy,dz].map(v=>Math.floor(radius/v));
 if(limits.some(v=>v>16))throw Error('Radius budget exceeded');
 const offsets=[];
 for(let z=-limits[2];z<=limits[2];z++)for(let y=-limits[1];y<=limits[1];y++)for(let x=-limits[0];x<=limits[0];x++)if(Math.hypot(x*dx,y*dy,z*dz)<=radius)offsets.push([x,y,z]);
 const passes=operation==='open'||operation==='close'?2:1;
 if(mask.length*offsets.length*passes>200000000)throw Error('Operation budget exceeded');
 function pass(input,dilate){
 const out=new Uint8Array(input.length);
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
 let value=dilate?0:1;
 for(const [a,b,c] of offsets){const i=x+a,j=y+b,k=z+c,v=i>=0&&j>=0&&k>=0&&i<nx&&j<ny&&k<nz?input[(k*ny+j)*nx+i]:0;
 if(dilate?v===1:v===0){value=v;break;}}
 out[(z*ny+y)*nx+x]=value;
 }return out;
 }
 if(operation==='open')return pass(pass(mask,false),true);
 if(operation==='close')return pass(pass(mask,true),false);
 return pass(mask,operation==='dilate');
}
const api={refine};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomMorphology=api;
})(globalThis);
