/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const collator=new Intl.Collator('pl',{sensitivity:'base',numeric:true});
 const normalize=v=>String(v??'').normalize('NFD').toLocaleLowerCase('pl').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/\s+/gu,' ').trim();
 const areas={
  head:['glowa','szyja','kark','head','neck','odcinek szyjny','glowa i szyja','head and neck','cervical spine'],
  shoulder:['bark','barki','staw barkowy','obrecz barkowa','shoulders','shoulder','stawy barkowe','shoulder girdle','shoulder joint'],
  arm:['ramie','ramiona','lokcie','przedramiona','nadgarstki','dlonie','lokiec','przedramie','nadgarstek','dlon','rece','arms','forearms','elbow','wrist','hand','konczyna gorna','konczyny gorne','upper limb','upper limbs','arm','forearm','hands','wrists'],
  torso:['klatka piersiowa','brzuch','plecy','grzbiet','kregoslup','odcinek piersiowy','odcinek ledzwiowy','chest','abdominals','lower back','middle back','back','tulow','trunk','torso','thoracic spine','lumbar spine'],
  hip:['biodro','biodra','miednica','posladki','hip','hips','glutes','biodra i miednica','pelvis','hip joint'],
  leg:['udo','uda','kolano','kolana','staw kolanowy','podudzie','lydka','lydki','quadriceps','hamstrings','calves','knee','leg','uda, kolana i podudzia','thigh','thighs','knees','lower leg','legs','calf','knee joint'],
  foot:['stopa','stopy','staw skokowy','kostka','foot','ankle','stopy i stawy skokowe','feet','ankles','ankle joint','stawy skokowe']
 };
 function matchesArea(region,area){
  if(!area)return true;
  if(!Object.hasOwn(areas,area))return false;
  if(typeof region!=='string')return false;
  const whole=normalize(region);
  const names=areas[area];
  if(names.includes(whole))return true;
  if(!/[,;\/\n\r|]/.test(region))return false;
  return region.split(/[,;\/\n\r|]+/).some(token=>names.includes(normalize(token)));
 }
 function timestamp(value){if(typeof value!=='number'&&typeof value!=='string')return 0;const n=Number(value);return Number.isFinite(n)&&n>=0?n:0;}
 function filterRows(rows,options={}){
  const words=normalize(options.search).split(/\s+/).filter(Boolean);
  return rows.filter(r=>{
   if(options.category&&r.category!==options.category)return false;
   if(options.difficulty&&r.difficulty!==options.difficulty)return false;
   if(options.region&&(typeof r.bodyRegion!=='string'||normalize(r.bodyRegion)!==normalize(options.region)))return false;
   if(!matchesArea(r.bodyRegion,options.area))return false;
   if(options.scope==='own'&&r.editable!==true||options.scope==='shared'&&r.editable===true)return false;
   if(options.noEquipment&&normalize(r.equipment)!=='')return false;
   if(words.length===0)return true;
   const content=normalize([r.title,r.description,r.instructions,r.bodyRegion,r.equipment,r.precautions,r.mediaReference].filter(v=>typeof v==='string').join(' '));
   return words.every(w=>content.includes(w));
  }).sort((a,b)=>{
   const diff=options.sort==='recent'?timestamp(b.updatedAt)-timestamp(a.updatedAt):0;
   return diff||collator.compare(a.title??'',b.title??'')||String(a.id).localeCompare(String(b.id));
  });
 }
 function regions(rows){
  const seen=new Map();
  for(const r of rows){if(typeof r.bodyRegion!=='string')continue;const value=r.bodyRegion.trim(),key=normalize(value);if(key&&!seen.has(key))seen.set(key,value);}
  // Numeric Polish collation can tie distinct options (e.g. "Strefa 02" and "Strefa 2").
  return [...seen].sort(([keyA,labelA],[keyB,labelB])=>
   collator.compare(labelA,labelB)||(keyA<keyB?-1:keyA>keyB?1:0)
  ).map(([,label])=>label);
 }
 function page(rows,index,size=25){
  if(!Number.isInteger(size)||size<1||size>100)throw Error('Invalid page size');
  const pages=Math.max(1,Math.ceil(rows.length/size)),current=Math.max(0,Math.min(pages-1,Number.isInteger(index)?index:0));
  return {rows:rows.slice(current*size,(current+1)*size),current,pages,total:rows.length};
 }
 const api={normalize,filterRows,regions,page,matchesArea};if(typeof module==='object'&&module.exports)module.exports=api;else root.PhysioCatalogueFilter=api;
})(globalThis);
