/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function create(spec,initial,budget=2000000){
 const {nx,ny,nz,dx,dy,dz}=spec,n=nx*ny*nz;
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||n>16777216||![dx,dy,dz].every(v=>Number.isFinite(v)&&v>0)||!(initial instanceof Uint8Array)||initial.length!==n||initial.some(v=>v>1)||!Number.isSafeInteger(budget)||budget<1||budget>2000000)throw Error('Invalid editor');
 const mask=initial.slice(),undoStack=[],redoStack=[];let used=0;
 function brush(center,radius,value){
 if(!Array.isArray(center)||center.length!==3||!center.every((v,i)=>Number.isInteger(v)&&v>=0&&v<[nx,ny,nz][i])||!Number.isFinite(radius)||radius<0||![0,1].includes(value))throw Error('Invalid brush');
 const [cx,cy,cz]=center,lo=[dx,dy,dz].map((s,i)=>Math.max(0,center[i]-Math.floor(radius/s))),hi=[dx,dy,dz].map((s,i)=>Math.min([nx,ny,nz][i]-1,center[i]+Math.floor(radius/s)));
 if(hi.reduce((p,v,i)=>p*(v-lo[i]+1),1)>budget)throw Error('Brush budget exceeded');
 const changed=[];
 for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
 const i=(z*ny+y)*nx+x;if(mask[i]!==value&&Math.hypot((x-cx)*dx,(y-cy)*dy,(z-cz)*dz)<=radius)changed.push(i);
 }
 if(!changed.length)return 0;
 const indices=Uint32Array.from(changed);
 for(const i of indices)mask[i]=value;
 for(const entry of redoStack)used-=entry.indices.length;
 redoStack.length=0;undoStack.push({indices,value});used+=indices.length;
 while(used>budget||undoStack.length>100)used-=undoStack.shift().indices.length;
 return indices.length;
 }
 function undo(){const e=undoStack.pop();if(!e)return false;for(const i of e.indices)mask[i]=1-e.value;redoStack.push(e);return true;}
 function redo(){const e=redoStack.pop();if(!e)return false;for(const i of e.indices)mask[i]=e.value;undoStack.push(e);return true;}
 return {brush,undo,redo,snapshot:()=>mask.slice(),state:()=>({undo:undoStack.length,redo:redoStack.length,historyVoxels:used})};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomBrushHistory=api;
})(globalThis);
