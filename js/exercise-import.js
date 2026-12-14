/* SPDX-License-Identifier: MIT */
// Original adapter for the documented Free Exercise DB JSON format.
(function(root){
 'use strict';
 function wellFormed(value){return !/[\uD800-\uDFFF]/u.test(value);}
 function truncate(value,limit){return Array.from(value).slice(0,limit).join('');}
 function map(record){
  if(!record||typeof record.name!=='string'||!record.name.trim()||!wellFormed(record.name)||Array.from(record.name.trim()).length>160)throw new Error('Invalid exercise name');
  const join=(v,sep)=>{if(!Array.isArray(v))return '';const strings=v.filter(x=>typeof x==='string');if(strings.some(x=>!wellFormed(x)))throw Error('Invalid Unicode text');return strings.join(sep);};
  if(typeof record.equipment==='string'&&!wellFormed(record.equipment))throw Error('Invalid Unicode text');
  const levels=['beginner','intermediate','advanced'];
  const category=record.category==='stretching'?'gymnastics':'fitness';
  return {title:record.name.trim(),category,description:'Źródło: Free Exercise DB (Unlicense); materiał do weryfikacji.',instructions:truncate(join(record.instructions,'\n'),16000),precautions:'Przed użyciem sprawdź technikę i przydatność ćwiczenia. Materiał nie jest indywidualnym zaleceniem rehabilitacyjnym.',equipment:typeof record.equipment==='string'?truncate(record.equipment,1000):'',bodyRegion:truncate(join(record.primaryMuscles,', '),160),difficulty:levels.includes(record.level)?record.level:'beginner',sets:0,repetitions:0,durationSeconds:0,restSeconds:0,mediaReference:''};
 }
 function key(exercise){
  return JSON.stringify([exercise.title,exercise.category,exercise.bodyRegion,exercise.equipment].map(v=>String(v??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')));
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