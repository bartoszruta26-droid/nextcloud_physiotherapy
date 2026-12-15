/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const uid=v=>typeof v==='string'&&v.length<=64&&/^[0-9]+(?:\.[0-9]+)+$/.test(v);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const norm=a=>Math.hypot(...a);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const near=(a,b,tol)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=tol);
 function vector(raw,count){
  if(typeof raw!=='string')return null;
  const parts=raw.split('\\').map(s=>s.trim());
  if(parts.length!==count||parts.some(s=>!s||s.length>16||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(s)))return null;
  const values=parts.map(Number);
  return values.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e7)?values:null;
 }
 function geometry(ds){
  const orientation=vector(ds.string('x00200037'),6),position=vector(ds.string('x00200032'),3),spacing=vector(ds.string('x00280030'),2),frame=ds.string('x00200052');
  const rows=ds.uint16?.('x00280010'),cols=ds.uint16?.('x00280011');
  const frames=ds.string('x00280008'),anatomy=ds.string('x00102210');
  if(anatomy!==undefined&&anatomy!==''&&anatomy!=='BIPED')return null;
  if(!orientation||!position||!spacing||spacing.some(x=>x<=0)||!uid(frame)||!Number.isInteger(rows)||rows<=0||!Number.isInteger(cols)||cols<=0||(frames!==undefined&&frames!=='1'))return null;
  const row=orientation.slice(0,3),col=orientation.slice(3);
  if(Math.abs(norm(row)-1)>0.001||Math.abs(norm(col)-1)>0.001||Math.abs(dot(row,col))>0.001)return null;
  return {orientation,position,spacing,frame,rows,cols};
 }
 function entry(ds,fileIndex){
  const study=ds.string('x0020000d'),series=ds.string('x0020000e'),sop=ds.string('x00080018');
  if(!uid(study)||!uid(series)||!uid(sop)||!Number.isSafeInteger(fileIndex)||fileIndex<0)throw Error('Missing valid study/series/instance UID');
  const raw=ds.string('x00200013');
  const n=typeof raw==='string'&&/^[+-]?\d{1,12}$/.test(raw.trim())?Number(raw):null;
  const modality=ds.string('x00080060');
  return {study,series,sop,fileIndex,instance:Number.isSafeInteger(n)?n:null,modality:typeof modality==='string'&&/^[A-Z0-9]{1,8}$/.test(modality)?modality:'?',geometry:geometry(ds)};
 }
 // Only an ordering check for parallel, single-frame slices; no diagnostic or MPR eligibility.
 function spatialOrder(items){
  if(!Array.isArray(items)||items.length<2)return null;
  const firstItem=items[0];
  if(!firstItem||!uid(firstItem.study)||!uid(firstItem.series))return null;
  const denseVector=(v,n)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>Number.isFinite(x)&&Math.abs(x)<=1e7);
  const validGeometry=g=>g&&uid(g.frame)&&Number.isSafeInteger(g.rows)&&g.rows>0&&Number.isSafeInteger(g.cols)&&g.cols>0&&denseVector(g.orientation,6)&&denseVector(g.position,3)&&denseVector(g.spacing,2)&&g.spacing.every(v=>v>0);
  if(Array.from(items).some(x=>!x||x.study!==firstItem.study||x.series!==firstItem.series||x.modality!==firstItem.modality||!Number.isSafeInteger(x.fileIndex)||x.fileIndex<0||!validGeometry(x.geometry)))return null;
  if(new Set(items.map(x=>x.fileIndex)).size!==items.length)return null;
  const base=firstItem.geometry;
  if(items.some(({geometry:g})=>g.frame!==base.frame||g.rows!==base.rows||g.cols!==base.cols||!near(g.spacing,base.spacing,0.0001)||!near(g.orientation,base.orientation,0.0001)))return null;
  const rawNormal=cross(base.orientation.slice(0,3),base.orientation.slice(3));
  const len=norm(rawNormal);if(!Number.isFinite(len)||len<0.99)return null;
  const normal=rawNormal.map(v=>v/len);
  const projected=items.map(item=>({item,position:dot(item.geometry.position,normal)})).sort((a,b)=>a.position-b.position);
  const gaps=projected.slice(1).map((v,i)=>v.position-projected[i].position);
  if(gaps.some(g=>!Number.isFinite(g)||g<=0.01))return null;
  const sorted=[...gaps].sort((a,b)=>a-b),mid=Math.floor(sorted.length/2);
  const median=sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  const uniform=gaps.every(g=>Math.abs(g-median)<=Math.max(0.01,median*0.01));
  const first=projected[0].item.geometry.position;
  const aligned=projected.every(({item})=>{
   const delta=item.geometry.position.map((v,i)=>v-first[i]),along=dot(delta,normal);
   return norm(delta.map((v,i)=>v-along*normal[i]))<=0.1;
  });
  return {items:projected.map(x=>x.item.fileIndex),uniform,aligned,medianGap:median};
 }
 function group(entries){
  const seen=new Set(),groups=new Map();let duplicates=0;
  for(const item of entries){
   if(seen.has(item.sop)){duplicates++;continue;}seen.add(item.sop);
   const key=item.study+'|'+item.series;
   if(!groups.has(key))groups.set(key,{study:item.study,series:item.series,items:[]});
   groups.get(key).items.push(item);
  }
  const studies=new Map(),result=[];
  for(const g of groups.values()){
   if(!studies.has(g.study))studies.set(g.study,studies.size+1);
   const modalities=new Set(g.items.map(x=>x.modality));
   const numbers=g.items.map(x=>x.instance);
   const ordered=numbers.every(Number.isSafeInteger)&&new Set(numbers).size===numbers.length;
   const spatial=modalities.size===1?spatialOrder(g.items):null;
   if(ordered)g.items.sort((a,b)=>a.instance-b.instance);
   else g.items.sort((a,b)=>a.fileIndex-b.fileIndex);
   result.push({studyNumber:studies.get(g.study),modality:modalities.size===1?g.items[0].modality:'?',ordered,sortMethod:spatial?'position':ordered?'instance':'selection',geometry:spatial?{uniform:spatial.uniform,aligned:spatial.aligned,medianGap:spatial.medianGap}:null,items:spatial?spatial.items:g.items.map(x=>x.fileIndex)});
  }
  return {groups:result,duplicates};
 }
 const api={entry,group,vector,geometry,spatialOrder};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSeries=api;
})(globalThis);
