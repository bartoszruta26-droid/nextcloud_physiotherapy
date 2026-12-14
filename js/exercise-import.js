/* SPDX-License-Identifier: MIT */
// Original adapter for the documented Free Exercise DB JSON format.
(function(root){
 'use strict';
 function wellFormed(value){return !/[\uD800-\uDFFF]/u.test(value);}
 function truncate(value,limit){return Array.from(value).slice(0,limit).join('');}
 class InvalidRecord extends Error{
  constructor(reason){super('Invalid exercise record');this.reason=reason;}
 }
 function map(record){
  if(!record||typeof record.name!=='string'||!record.name.trim())throw new InvalidRecord('missingName');
  if(!wellFormed(record.name))throw new InvalidRecord('invalidUnicode');
  if(Array.from(record.name.trim()).length>160)throw new InvalidRecord('nameTooLong');
  const join=(v,sep)=>{if(!Array.isArray(v))return '';const strings=v.filter(x=>typeof x==='string');if(strings.some(x=>!wellFormed(x)))throw new InvalidRecord('invalidUnicode');return strings.join(sep);};
  if(typeof record.equipment==='string'&&!wellFormed(record.equipment))throw new InvalidRecord('invalidUnicode');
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
  const rejectionReasons={missingName:0,nameTooLong:0,invalidUnicode:0,other:0};
  for(const record of records){
   try{const item=map(record),id=key(item);if(seen.has(id)){duplicates++;continue;}seen.add(id);items.push(item);}catch(e){rejected++;rejectionReasons[e instanceof InvalidRecord?e.reason:'other']++;}
  }
  return {items,rejected,duplicates,rejectionReasons};
 }
 function describeRejections(reasons){
  const labels={missingName:'brak nazwy',nameTooLong:'za długa nazwa',invalidUnicode:'niepoprawny Unicode',other:'inne błędy'};
  return Object.keys(labels).filter(k=>Number.isSafeInteger(reasons?.[k])&&reasons[k]>0).map(k=>labels[k]+': '+reasons[k]).join('; ');
 }
 const api={map,key,prepare,describeRejections};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioImport=api;
})(globalThis);