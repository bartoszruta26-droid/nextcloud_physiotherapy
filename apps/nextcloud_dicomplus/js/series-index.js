/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const uid=v=>typeof v==='string'&&v.length<=64&&/^[0-9]+(?:\.[0-9]+)+$/.test(v);
 function entry(ds,fileIndex){
  const study=ds.string('x0020000d'),series=ds.string('x0020000e'),sop=ds.string('x00080018');
  if(!uid(study)||!uid(series)||!uid(sop)||!Number.isSafeInteger(fileIndex)||fileIndex<0)throw Error('Missing valid study/series/instance UID');
  const raw=ds.string('x00200013');
  const n=typeof raw==='string'&&/^[+-]?\d{1,12}$/.test(raw.trim())?Number(raw):null;
  const modality=ds.string('x00080060');
  return {study,series,sop,fileIndex,instance:Number.isSafeInteger(n)?n:null,modality:typeof modality==='string'&&/^[A-Z0-9]{1,8}$/.test(modality)?modality:'?'};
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
   if(ordered)g.items.sort((a,b)=>a.instance-b.instance);
   else g.items.sort((a,b)=>a.fileIndex-b.fileIndex);
   result.push({studyNumber:studies.get(g.study),modality:modalities.size===1?g.items[0].modality:'?',ordered,items:g.items.map(x=>x.fileIndex)});
  }
  return {groups:result,duplicates};
 }
 const api={entry,group};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioDicomSeries=api;
})(globalThis);
