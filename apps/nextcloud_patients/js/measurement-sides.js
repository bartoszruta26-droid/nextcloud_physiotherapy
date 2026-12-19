/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 // Input is the validated history of the currently open patient.
 function comparisonDays(group,groups){
  if(group.kind || !['left','right'].includes(group.side) || !group.bodyRegion?.trim())return [];
  const opposite=group.side==='left'?'right':'left';
  const other=groups.find(g=>!g.kind && g.side===opposite &&
   ['metric','unit','method','bodyRegion','version','context'].every(key=>g[key]===group[key]));
  if(!other)return [];
  const days=new Map();
  for(const series of [group,other]){
   for(const point of series.points){
    if(!days.has(point.date))days.set(point.date,{date:point.date,left:[],right:[]});
    days.get(point.date)[series.side].push(point);
   }
  }
  return [...days.values()].filter(d=>d.left.length && d.right.length).reverse();
 }
 function render(parent,group,groups,el){
  const days=comparisonDays(group,groups);
  if(!days.length)return;
  const panel=el(parent,'fieldset');
  el(panel,'legend','Porównanie lewej i prawej strony');
  el(panel,'p',[group.metric,group.bodyRegion,group.method,group.unit,group.version,group.context].filter(Boolean).join(' · '));
  el(panel,'p','Sprawdź, czy oba pomiary pochodzą z tego samego badania. Wspólna data nie potwierdza wspólnej wizyty.');
  const date=el(el(panel,'label','Data badania '),'select');
  days.forEach((day,i)=>{el(date,'option',day.date).value=String(i)});
  const left=el(el(panel,'label','Lewa strona '),'select');
  const right=el(el(panel,'label','Prawa strona '),'select');
  const result=el(panel,'output');
  result.setAttribute('aria-live','polite');
  const history=el(panel,'details');
  el(history,'summary','Zmiany pomiarów między dniami');
  const selected=new Map();
  const timeline=el(history,'table');
  el(timeline,'caption','Wybrane pary pomiarów w jednostce '+group.unit);
  const header=el(el(timeline,'thead'),'tr');
  for(const name of ['Data','Lewa','Prawa','Prawa − lewa'])el(header,'th',name).scope='col';
  const rows=el(timeline,'tbody');
  const format=n=>n.toLocaleString('pl-PL',{maximumFractionDigits:6});
  const ordered=days.slice().sort((a,b)=>a.date.localeCompare(b.date));
  for(const day of ordered){
   if(day.left.length===1 && day.right.length===1)selected.set(day,[day.left[0],day.right[0]]);
  }
  const origin=el(el(history,'label','Dzień odniesienia '),'select');
  ordered.forEach((day,i)=>{el(origin,'option',day.date).value=String(i);});
  origin.value='0';
  const plot=el(history,'div');
  origin.onchange=redraw;
  function plotChanges(){
   plot.replaceChildren();
   const base=selected.get(ordered[origin.value]);
   if(!base){el(plot,'p','Wybierz oba wpisy dla dnia odniesienia.');return;}
   const data=ordered.map(day=>selected.get(day)?.map((p,i)=>
    (Math.round(Number(p.value)*1e6)-Math.round(Number(base[i].value)*1e6))/1e6));
   const range=data.reduce((max,p)=>p?Math.max(max,Math.abs(p[0]),Math.abs(p[1])):max,0);
   el(plot,'p','Zmiana względem '+ordered[origin.value].date+' ('+group.unit+'). Środek skali oznacza zero.');
   data.forEach((pair,i)=>{
    if(!pair)return;
    const line=el(plot,'div');
    el(line,'strong',ordered[i].date+' ');
    pair.forEach((value,j)=>{
     const name=j?'Prawa':'Lewa';
     el(line,'span',' '+name+' '+format(value)+' ');
     if(!range)return;
     const bar=el(line,'meter');
     bar.min=-range;bar.max=range;bar.value=value;
     bar.setAttribute('aria-label',ordered[i].date+' '+name);
    });
   });
  }
  function redraw(){
   plotChanges();
   rows.replaceChildren();
   for(const day of ordered){
    const row=el(rows,'tr');
    el(row,'th',day.date).scope='row';
    const pair=selected.get(day);
    if(!pair){
     el(row,'td','Wybierz wpisy dla tej daty').colSpan=3;
     continue;
    }
    const [l,r]=pair.map(point=>Number(point.value));
    pair.forEach(point=>el(row,'td',format(Number(point.value))+' (nr '+point.sequence+')'));
    el(row,'td',format(r-l));
   }
  }
  function update(){
   const day=days[date.value];
   const a=day.left[left.value],b=day.right[right.value];
   if(a && b)selected.set(day,[a,b]);
   else selected.delete(day);
   redraw();
   if(!a || !b){
    result.textContent='Wybierz pomiar dla każdej strony.';
    return;
   }
   const delta=(Math.round(Number(b.value)*1e6)-Math.round(Number(a.value)*1e6))/1e6;
   result.textContent='Prawa − lewa: '+(delta>0?'+':'')+
    delta.toLocaleString('pl-PL',{maximumFractionDigits:6})+' '+group.unit;
  }
  function changeDay(){
   const day=days[date.value];
   for(const [select,points] of [[left,day.left],[right,day.right]]){
    select.replaceChildren();
    if(points.length>1)el(select,'option','Wybierz wpis').value='';
    points.forEach((p,i)=>{el(select,'option','Nr '+p.sequence+' · '+p.value+' '+group.unit).value=String(i)});
    const saved=selected.get(day)?.[select===left?0:1];
    select.value=saved?String(points.indexOf(saved)):points.length===1?'0':'';
   }
   update();
  }
  date.addEventListener('change',changeDay);
  left.addEventListener('change',update);
  right.addEventListener('change',update);
  date.value='0';
  changeDay();
 }
 globalThis.PatientMeasurementSides=render;
})();
