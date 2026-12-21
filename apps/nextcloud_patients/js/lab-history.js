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
 function add(parent,tag,text){
  const node=document.createElement(tag);
  node.textContent=text;
  parent.append(node);
  return node;
 }
 function table(parent,group){
  const deltas=changes(group);
  const grid=add(parent,'table','');
  add(grid,'caption',group[0].name+' · '+group[0].unit);
  const header=add(grid,'tr','');
  for(const title of ['Data','Wynik','Od','Do','Zmiana'])add(header,'th',title).scope='col';
  for(let i=group.length-1;i>=0;i--){
   const row=group[i],line=add(grid,'tr','');
   add(line,'th',row.date).scope='row';
   for(const value of [row.value,row.low,row.high])add(line,'td',value??'—');
   const delta=deltas[i];
   add(line,'td',delta===null?'—':Number(delta.toPrecision(10)));
  }
 }
})();
