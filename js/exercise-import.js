/* SPDX-License-Identifier: MIT */
// Original adapter for the documented Free Exercise DB JSON format.
(function(root){
 'use strict';
 function map(record){
  if(!record||typeof record.name!=='string'||!record.name.trim()||record.name.length>160)throw new Error('Invalid exercise name');
  const join=(v,sep)=>Array.isArray(v)?v.filter(x=>typeof x==='string').join(sep):'';
  const levels=['beginner','intermediate','advanced'];
  const category=record.category==='stretching'?'gymnastics':'fitness';
  return {title:record.name.trim(),category,description:'Źródło: Free Exercise DB (Unlicense); materiał do weryfikacji.',instructions:join(record.instructions,'\n').slice(0,16000),precautions:'Przed użyciem sprawdź technikę i przydatność ćwiczenia. Materiał nie jest indywidualnym zaleceniem rehabilitacyjnym.',equipment:typeof record.equipment==='string'?record.equipment.slice(0,1000):'',bodyRegion:join(record.primaryMuscles,', ').slice(0,160),difficulty:levels.includes(record.level)?record.level:'beginner',sets:0,repetitions:0,durationSeconds:0,restSeconds:0,mediaReference:''};
 }
 function key(exercise){
  return [exercise.title,exercise.category,exercise.bodyRegion,exercise.equipment].map(v=>String(v??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')).join('\u001f');
 }
 function prepare(records,existing=[]){
  if(!Array.isArray(records)||records.length>5000||!Array.isArray(existing))throw Error('Oczekiwano tablicy do 5000 rekordów');
  const seen=new Set(existing.map(key)),items=[];let rejected=0,duplicates=0;
  for(const record of records){
   try{const item=map(record),id=key(item);if(seen.has(id)){duplicates++;continue;}seen.add(id);items.push(item);}catch(e){rejected++;}
  }
  return {items,rejected,duplicates};
 }
 const api={map,key,prepare};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioImport=api;
})(globalThis);