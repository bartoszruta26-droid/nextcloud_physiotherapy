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
 function changes(group,boundary){
  const counts=new Map();
  for(const row of group)counts.set(row.date,(counts.get(row.date)||0)+1);
  return group.map((row,i)=>{
   const prev=group[i-1];
   if(!prev||prev.date===boundary||counts.get(row.date)>1||counts.get(prev.date)>1)return null;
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
  const deltas=changes(group,more.hidden?null:rows[rows.length-1]?.date);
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
 function plot(parent,group){
  if(group.length<2)return;
  const start=Date.parse(group[0].date),span=Date.parse(group[group.length-1].date)-start;
  if(!span)return;
  let min=Infinity,max=-Infinity;
  for(const row of group){min=Math.min(min,row.value);max=Math.max(max,row.value);}
  const canvas=add(parent,'canvas','');
  canvas.width=640;canvas.height=170;
  canvas.style.maxWidth='100%';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.fillStyle=getComputedStyle(parent).color;
  ctx.font='14px sans-serif';
  ctx.fillText(String(max),4,16);
  if(min!==max)ctx.fillText(String(min),4,140);
  ctx.fillText(group[0].date,8,165);
  ctx.fillText(group[group.length-1].date,546,165);
  for(const row of group){
   const x=12+616*(Date.parse(row.date)-start)/span;
   const y=max===min?75:124-96*(row.value-min)/(max-min);
   ctx.beginPath();ctx.arc(x,y,4,0,2*Math.PI);ctx.fill();
  }
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={series,changes,mergePage};return;}
 const box=document.getElementById('lab-history');
 if(!box)return;
 const [reload,more]=box.querySelectorAll('button');
 const select=box.querySelector('select'),status=box.querySelector('[role=status]'),output=box.querySelector('div');
 let rows=[],groups=new Map(),read=null,ticket=0;
 function render(){
  output.replaceChildren();
  const group=groups.get(select.value);
  if(!group)return;
  plot(output,group);
  table(output,group);
 }
 select.onchange=render;
 function display(page){
  const key=select.value;
  groups=series(rows);
  select.replaceChildren();
  for(const [id,group] of groups){
   const {name,unit,loinc}=group[0];
   select.add(new Option([name,loinc,unit].filter(Boolean).join(' · ')+' ('+group.length+')',id));
  }
  if(groups.has(key))select.value=key;
  select.disabled=!groups.size;
  more.hidden=!page.hasMore;
  status.textContent='Wczytane wyniki: '+rows.length+(page.hasMore?' · historia częściowa':' · koniec historii');
  render();
 }
 function reset(reader=null){
  ticket++;
  read=reader;
  box.open=false;
  box.hidden=!reader;
  reload.disabled=false;
  more.hidden=true;
  more.disabled=false;
  status.textContent='';
  rows=[];
  groups.clear();
  select.replaceChildren();
  select.disabled=true;
  output.replaceChildren();
 }
 async function load(append){
  if(!read||reload.disabled)return;
  const request=++ticket;
  reload.disabled=more.disabled=true;
  status.textContent='Pobieranie wyników…';
  if(!append){
   rows=[];groups.clear();select.replaceChildren();output.replaceChildren();more.hidden=true;
  }
  try{
   const page=await read(rows.length);
   if(request!==ticket)return;
   rows=mergePage(rows,page);
   display(page);
  }catch{
   if(request!==ticket)return;
   rows=[];groups.clear();select.replaceChildren();output.replaceChildren();more.hidden=true;
   status.textContent='Nie można potwierdzić historii. Pobierz wyniki od początku.';
  }finally{
   if(request===ticket)reload.disabled=more.disabled=false;
  }
 }
 reload.onclick=()=>load(false);
 more.onclick=()=>load(true);
 globalThis.PatientLabHistory={reset};
})();
