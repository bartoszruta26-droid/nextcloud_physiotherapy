/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 function format(plan){
  if(!plan||typeof plan.title!=='string'||!plan.title.trim()||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)throw Error('Nieprawidłowy konspekt');
  const lf=value=>value.replace(/\r\n?/g,'\n');
  const lines=[lf(plan.title)];
  const add=(record,key,label)=>{if(typeof record[key]==='string'&&record[key].trim())lines.push(label+': '+lf(record[key]));};
  add(plan,'description','Opis');
  const fields={section:'Sekcja',instructions:'Instrukcja',precautions:'Środki ostrożności',equipment:'Sprzęt',notes:'Uwagi'};
  const doses={sets:['Serie',100],repetitions:['Powtórzenia',1000],durationSeconds:['Czas (s)',86400],restSeconds:['Przerwa (s)',3600]};
  for(const [index,item] of plan.items.entries()){
   if(!item||typeof item.title!=='string'||!item.title.trim())throw Error('Brak nazwy pozycji');
   lines.push('',(index+1)+'. '+lf(item.title));
   for(const [key,label] of Object.entries(fields))add(item,key,label);
   for(const [key,[label,max]] of Object.entries(doses)){
    if(Number.isSafeInteger(item[key])&&item[key]>=0&&item[key]<=max)lines.push(label+': '+item[key]);
   }
  }
  return lines.join('\n')+'\n';
 }
 const api={format};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioPlanText=api;
})(globalThis);
