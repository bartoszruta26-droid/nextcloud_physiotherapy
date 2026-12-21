/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const MAX_TEMPLATES=20,MAX_ITEMS=100,MAX_NAME=100;
 const limits={sets:100,repetitions:1000,durationSeconds:86400,restSeconds:3600};
 function hasVisibleName(value){return typeof value==='string'&&/[^\p{White_Space}\p{Cf}]/u.test(value.trim());}
 function isValidName(value){
  if(typeof value!=='string')return false;
  const name=value.trim();
  return hasVisibleName(name)&&name.length<=MAX_NAME*2&&Array.from(name).length<=MAX_NAME;
 }
 function nameOf(value){
  if(typeof value!=='string')throw Error('Podaj nazwę szablonu.');
  const name=value.trim();
  if(name&&!hasVisibleName(name))throw Error('Nazwa szablonu musi zawierać widoczny znak.');
  if(!isValidName(value))throw Error('Nazwa szablonu musi mieć 1–100 znaków.');
  return name;
 }
 function keyOf(name){return nameOf(name).normalize('NFKC').toLocaleLowerCase('pl');}
 function copyItems(items){
  if(!Array.isArray(items)||!items.length||items.length>MAX_ITEMS)throw Error('Szablon musi zawierać 1–100 ćwiczeń.');
  return Array.from(items,item=>{
   if(!item||typeof item.title!=='string'||!item.title.trim()||typeof item.section!=='string'||typeof item.notes!=='string')throw Error('Nieprawidłowa pozycja szablonu.');
   const clone={exerciseId:typeof item.exerciseId==='string'?item.exerciseId:null,title:item.title,section:item.section,notes:item.notes};
   for(const [key,max] of Object.entries(limits)){
    if(!Number.isSafeInteger(item[key])||item[key]<0||item[key]>max)throw Error('Nieprawidłowy parametr: '+key);
    clone[key]=item[key];
   }
   return clone;
  });
 }
 function create(){
  const records=new Map();
  return Object.freeze({
   list(){return Array.from(records.values(),r=>({name:r.name,count:r.items.length})).sort((a,b)=>a.name.localeCompare(b.name,'pl'));},
   save(name,items){
    const display=nameOf(name),key=keyOf(display);
    if(records.has(key))throw Error('Szablon o tej nazwie już istnieje.');
    if(records.size>=MAX_TEMPLATES)throw Error('Limit 20 szablonów sesji.');
    records.set(key,{name:display,items:copyItems(items)});return display;
   },
   load(name){const record=records.get(keyOf(name));return record?copyItems(record.items):null;},
   rename(oldName,newName){
    const oldKey=keyOf(oldName),record=records.get(oldKey);if(!record)return null;
    const display=nameOf(newName),newKey=keyOf(display);
    if(newKey!==oldKey&&records.has(newKey))throw Error('Szablon o tej nazwie już istnieje.');
    records.delete(oldKey);records.set(newKey,{name:display,items:record.items});return display;
   },
   remove(name){return records.delete(keyOf(name));},
   clear(){records.clear();}
  });
 }
 function inspect(items,catalogue,draftCount){
  const count=Array.isArray(items)?items.length:0;
  const ids=new Set(catalogue.map(x=>x.id));
  const missing=count?items.filter(x=>!ids.has(x.exerciseId)).length:0;
  return {count,missing,canPaste:count>0&&missing===0&&Number.isInteger(draftCount)&&draftCount>=0&&draftCount+count<=MAX_ITEMS};
 }
 const api=Object.freeze({create,copyItems,inspect,isValidName,hasVisibleName,MAX_TEMPLATES});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioSectionTemplates=api;
})(globalThis);
