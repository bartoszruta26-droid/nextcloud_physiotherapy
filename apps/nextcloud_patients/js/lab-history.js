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
})();
