/* SPDX-License-Identifier: MIT */
(function(root){
'use strict';
function create({nx,ny,nz,spacing}){
 const n=nx*ny*nz;
 if(![nx,ny,nz].every(v=>Number.isSafeInteger(v)&&v>0)||n>16777216||!Array.isArray(spacing)||spacing.length!==3||!spacing.every(v=>Number.isFinite(v)&&v>0&&v<=1000))throw Error('Invalid volume geometry');
 const labels=new Uint16Array(n),definitions=new Map();let revision=0;
 function define(id,name,color){
  if(!Number.isInteger(id)||id<1||id>65535||typeof name!=='string'||!name.trim()||name.length>120||typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid label');
  definitions.set(id,{id,name:name.trim(),color});revision++;
 }
 function apply(id,mask,{mode='add',overwrite=false,expectedRevision=revision}={}){
  if(!definitions.has(id)||!(mask instanceof Uint8Array)||mask.length!==n||!['add','subtract','replace'].includes(mode)||typeof overwrite!=='boolean'||expectedRevision!==revision)throw Error('Invalid edit or stale revision');
  for(let i=0;i<n;i++)if(mask[i]>1)throw Error('Invalid binary mask');
  let changed=0;
  for(let i=0;i<n;i++){
   const old=labels[i];let next=old;
   if(mode==='subtract'){if(mask[i]&&old===id)next=0;}
   else if(mask[i]&&(old===0||old===id||overwrite))next=id;
   else if(mode==='replace'&&old===id&&!mask[i])next=0;
   if(next!==old){labels[i]=next;changed++;}
  }
  if(changed)revision++;
  return {changed,revision};
 }
 function isolate(id){if(!definitions.has(id))throw Error('Unknown label');return Uint8Array.from(labels,v=>v===id?1:0);}
 function statistics(){
  const counts=new Uint32Array(65536);
  for(const id of labels)counts[id]++;
  const voxelMm3=spacing[0]*spacing[1]*spacing[2];
  return Array.from(definitions.values(),d=>({...d,voxels:counts[d.id],volumeMm3:counts[d.id]*voxelMm3}));
 }
 return {define,apply,isolate,statistics,snapshot:()=>({revision,labels:labels.slice(),definitions:Array.from(definitions.values(),d=>({...d}))}),get revision(){return revision;}};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomLabelVolume=api;
})(globalThis);
