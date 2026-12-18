/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function create(s,initial,maxHistory=16){
 const d=[s.nx,s.ny,s.nz],sp=[s.dx,s.dy,s.dz],size=d.reduce((a,b)=>a*b,1);
 if(!d.every(v=>Number.isSafeInteger(v)&&v>0)||size>16777216||!sp.every(v=>Number.isFinite(v)&&v>0)||!(initial instanceof Uint8Array)||initial.length!==size||initial.some(v=>v>1)||!Number.isInteger(maxHistory)||maxHistory<1||maxHistory>32)throw Error('Invalid editor geometry');
 const mask=initial.slice(),undo=[],redo=[];let bytes=0;
 function brush(center,radius,value,plane=null){
  if(!Array.isArray(center)||center.length!==3||!center.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=d[i]-1)||!Number.isFinite(radius)||radius<=0||radius>100||![0,1].includes(value)||!(plane===null||[0,1,2].includes(plane)))throw Error('Invalid brush');
  const lo=center.map((v,i)=>Math.max(0,Math.ceil(v-radius/sp[i]))),hi=center.map((v,i)=>Math.min(d[i]-1,Math.floor(v+radius/sp[i])));
  if(plane!==null)lo[plane]=hi[plane]=Math.round(center[plane]);
  const changes=[];
  for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
   const p=[x,y,z];if(p.reduce((a,v,i)=>a+(i===plane?0:((v-center[i])*sp[i])**2),0)>radius**2)continue;
   const k=(z*d[1]+y)*d[0]+x;if(mask[k]!==value){if(changes.length>=1000000)throw Error('Brush budget exceeded');changes.push(k);}
  }
  if(!changes.length)return 0;
  const entry={indices:Uint32Array.from(changes),value};for(const k of entry.indices)mask[k]=value;
  redo.length=0;undo.push(entry);bytes+=entry.indices.byteLength;
  while(undo.length>maxHistory||bytes>16777216){bytes-=undo.shift().indices.byteLength;}
  return changes.length;
 }
 function back(){const e=undo.pop();if(!e)return false;bytes-=e.indices.byteLength;for(const k of e.indices)mask[k]=1-e.value;redo.push(e);return true;}
 function forward(){const e=redo.pop();if(!e)return false;for(const k of e.indices)mask[k]=e.value;undo.push(e);bytes+=e.indices.byteLength;return true;}
 function stats(){let count=0;for(const v of mask)count+=v;return {voxels:count,volumeMm3:count*sp[0]*sp[1]*sp[2]};}
 return {brush,undo:back,redo:forward,snapshot:()=>mask.slice(),stats};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSegmentEditor=api;
})(globalThis);
