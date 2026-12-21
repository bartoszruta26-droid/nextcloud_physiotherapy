/* SPDX-License-Identifier: MIT */
// Original adapter for the documented Free Exercise DB JSON format.
(function(root){
 'use strict';
 function wellFormed(value){return !/[\uD800-\uDFFF]/u.test(value);}
 // Same text controls as ExerciseData::validate; tabs and line breaks stay usable.
 function rejectTextControls(value){if(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value))throw new InvalidRecord('other');}
 // A title containing only separators and formatting has no visible name.
 function requireVisibleTitle(value){if(!/[^\p{White_Space}\p{Cf}]/u.test(value))throw new InvalidRecord('missingName');}
 function truncate(value,limit){return Array.from(value).slice(0,limit).join('');}
 class InvalidRecord extends Error{
  constructor(reason){super('Invalid exercise record');this.reason=reason;}
 }
 function map(record){
  if(!record||typeof record.name!=='string'||!record.name.trim())throw new InvalidRecord('missingName');
  if(!wellFormed(record.name))throw new InvalidRecord('invalidUnicode');
  rejectTextControls(record.name);
  requireVisibleTitle(record.name);
  if(Array.from(record.name.trim()).length>160)throw new InvalidRecord('nameTooLong');
  const join=(v,sep)=>{if(!Array.isArray(v))return '';const strings=v.filter(x=>typeof x==='string');if(strings.some(x=>!wellFormed(x)))throw new InvalidRecord('invalidUnicode');strings.forEach(rejectTextControls);return strings.join(sep);};
  if(typeof record.equipment==='string'&&!wellFormed(record.equipment))throw new InvalidRecord('invalidUnicode');
  if(typeof record.equipment==='string')rejectTextControls(record.equipment);
  const levels=['beginner','intermediate','advanced'];
  const category=record.category==='stretching'?'gymnastics':'fitness';
  return {title:record.name.trim(),category,description:'Źródło: Free Exercise DB (Unlicense); materiał do weryfikacji.',instructions:truncate(join(record.instructions,'\n'),16000),precautions:'Przed użyciem sprawdź technikę i przydatność ćwiczenia. Materiał nie jest indywidualnym zaleceniem rehabilitacyjnym.',equipment:typeof record.equipment==='string'?truncate(record.equipment,1000):'',bodyRegion:truncate(join(record.primaryMuscles,', '),160),difficulty:levels.includes(record.level)?record.level:'beginner',sets:0,repetitions:0,durationSeconds:0,restSeconds:0,mediaReference:''};
 }
 function key(exercise){
  return JSON.stringify([exercise.title,exercise.category,exercise.bodyRegion,exercise.equipment].map(v=>String(v??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')));
 }
 // App-owned CSV format: comma-delimited, quoted fields, doubled quotes, LF/CRLF.
 // Parse only local text. No spreadsheet execution, external media, or inherited license.
 function parseCsv(text){
  if(typeof text!=='string'||text.length>10000000)throw Error('Limit CSV: 10 MB');
  text=text.replace(/^\uFEFF/,'');
  const rows=[];let row=[],field='',quoted=false,closed=false;
  const endField=()=>{row.push(field);field='';closed=false;if(row.length>8)throw Error('Za dużo kolumn CSV');};
  const endRow=()=>{
   // Ignore whitespace-only physical lines, not quoted or comma-delimited records.
   const hasRecord=row.length>0||closed||/[^ \t]/.test(field);
   endField();
   if(hasRecord){rows.push(row);if(rows.length>5001)throw Error('Limit CSV: 5000 rekordów');}
   row=[];
  };
  for(let i=0;i<text.length;i++){
   const ch=text[i];
   if(quoted){
    if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
    else field+=ch;
   }else if(ch===',')endField();
   else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;endRow();}
   else if(closed)throw Error('Niepoprawne zakończenie pola CSV');
   else if(ch==='"'){if(field!=='')throw Error('Niepoprawny cudzysłów CSV');quoted=true;}
   else field+=ch;
   if(field.length>64000)throw Error('Zbyt długie pole CSV');
  }
  if(quoted)throw Error('Niezamknięte pole CSV');
  if(field!==''||row.length||closed)endRow();
  if(!rows.length)throw Error('Brak nagłówka CSV');
  const headers=rows.shift().map(x=>x.trim());
  const allowed=['title','category','description','instructions','precautions','equipment','bodyRegion','difficulty'];
  if(new Set(headers).size!==headers.length||!headers.includes('title')||!headers.includes('category')||headers.some(x=>!allowed.includes(x)))throw Error('Nieobsługiwany nagłówek CSV');
  return rows.map(values=>{
   if(values.length!==headers.length)throw Error('Niezgodna liczba kolumn CSV');
   return Object.fromEntries(headers.map((h,i)=>[h,values[i]]));
  });
 }
 function mapCsv(record){
  const title=record?.title;
  if(typeof title!=='string'||!title.trim())throw new InvalidRecord('missingName');
  if(!wellFormed(title))throw new InvalidRecord('invalidUnicode');
  rejectTextControls(title);
  requireVisibleTitle(title);
  if(Array.from(title.trim()).length>160)throw new InvalidRecord('nameTooLong');
  if(!['gymnastics','fitness','rehabilitation'].includes(record.category))throw new InvalidRecord('other');
  const difficulty=record.difficulty||'beginner';
  if(!['beginner','intermediate','advanced'].includes(difficulty))throw new InvalidRecord('other');
  const clean=(key,limit)=>{
   const value=record[key]??'';
   if(!wellFormed(value))throw new InvalidRecord('invalidUnicode');
   rejectTextControls(value);
   if(Array.from(value).length>limit)throw new InvalidRecord('other');
   return value;
  };
  const provenance='Źródło: lokalny CSV (licencja niezweryfikowana).';
  const notice='Zweryfikuj instrukcje i przydatność ćwiczenia przed użyciem.';
  const description=clean('description',12000-Array.from(provenance).length-1);
  const precautions=clean('precautions',6000-Array.from(notice).length-1);
  return {title:title.trim(),category:record.category,description:[provenance,description].filter(Boolean).join('\n'),instructions:clean('instructions',16000),precautions:[notice,precautions].filter(Boolean).join('\n'),equipment:clean('equipment',1000),bodyRegion:clean('bodyRegion',160),difficulty,sets:0,repetitions:0,durationSeconds:0,restSeconds:0,mediaReference:''};
 }
 function prepare(records,existing=[]){return prepareMapped(records,existing,map);}
 function prepareCsv(text,existing=[]){return prepareMapped(parseCsv(text),existing,mapCsv);}
 function prepareMapped(records,existing,mapper){
  if(!Array.isArray(records)||records.length>5000||!Array.isArray(existing))throw Error('Oczekiwano tablicy do 5000 rekordów');
  const seen=new Set(existing.map(key)),items=[];let rejected=0,duplicates=0;
  const rejectionReasons={missingName:0,nameTooLong:0,invalidUnicode:0,other:0};
  for(const record of records){
   try{const item=mapper(record),id=key(item);if(seen.has(id)){duplicates++;continue;}seen.add(id);items.push(item);}catch(e){rejected++;rejectionReasons[e instanceof InvalidRecord?e.reason:'other']++;}
  }
  return {items,rejected,duplicates,rejectionReasons};
 }
 function decodeImportText(bytes){
  if(typeof bytes?.byteLength!=='number'||bytes.byteLength>10000000)throw Error('Limit pliku: 10 MB');
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch(e){throw Error('Plik nie jest poprawnym tekstem UTF-8');}
 }
 function prepareFile(text,name,existing=[]){
  if(typeof text!=='string'||text.length>10000000)throw Error('Limit pliku: 10 MB');
  const filename=String(name??'').toLowerCase();
  if(filename.endsWith('.csv'))return prepareCsv(text,existing);
  if(filename.endsWith('.json'))return prepare(JSON.parse(text.replace(/^\uFEFF/,'')),existing);
  throw Error('Wybierz plik .json lub .csv');
 }
 function describeRejections(reasons){
  const labels={missingName:'brak nazwy',nameTooLong:'za długa nazwa',invalidUnicode:'niepoprawny Unicode',other:'inne błędy'};
  return Object.keys(labels).filter(k=>Number.isSafeInteger(reasons?.[k])&&reasons[k]>0).map(k=>labels[k]+': '+reasons[k]).join('; ');
 }
 const api={map,key,prepare,prepareCsv,prepareFile,decodeImportText,describeRejections};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioImport=api;
})(globalThis);