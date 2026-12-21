/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function series(rows){
  const groups=new Map();
  for(const row of rows){
   const key=JSON.stringify([row.loinc,row.name,row.unit]);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(row);
  }
  for(const group of groups.values()){
   group.sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt-b.createdAt||a.id.localeCompare(b.id));
  }
  return groups;
 }
 function changes(group){
  const counts=new Map();
  for(const row of group)counts.set(row.date,(counts.get(row.date)||0)+1);
  return group.map((row,i)=>{
   const prev=group[i-1];
   if(!prev||counts.get(row.date)>1||counts.get(prev.date)>1)return null;
   return row.value-prev.value;
  });
 }
 function mergePage(rows,page){
  if(!Array.isArray(page?.items)||typeof page.hasMore!=='boolean'||page.items.length>50||
   (page.hasMore&&page.items.length!==50))throw Error();
  const ids=new Set(rows.map(row=>row.id));
  for(const row of page.items){
   if(!row.id||ids.has(row.id)||typeof row.date!=='string'||!Number.isFinite(row.value))throw Error();
   ids.add(row.id);
  }
  return rows.concat(page.items);
 }
})();
