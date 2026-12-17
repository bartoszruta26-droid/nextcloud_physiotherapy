/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 // Input is the validated history of the currently open patient.
 function comparisonDays(group,groups){
  if(group.kind || !['left','right'].includes(group.side) || !group.bodyRegion?.trim())return [];
  const opposite=group.side==='left'?'right':'left';
  const other=groups.find(g=>!g.kind && g.side===opposite &&
   ['metric','unit','method','bodyRegion'].every(key=>g[key]===group[key]));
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
  el(panel,'p',[group.metric,group.bodyRegion,group.method,group.unit].join(' · '));
  el(panel,'p','Sprawdź, czy oba pomiary pochodzą z tego samego badania. Wspólna data nie potwierdza wspólnej wizyty.');
  const date=el(el(panel,'label','Data badania '),'select');
  days.forEach((day,i)=>{el(date,'option',day.date).value=String(i)});
  const left=el(el(panel,'label','Lewa strona '),'select');
  const right=el(el(panel,'label','Prawa strona '),'select');
  const result=el(panel,'output');
  result.setAttribute('aria-live','polite');
  function update(){
   const day=days[date.value];
   const a=day.left[left.value],b=day.right[right.value];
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
    select.value=points.length===1?'0':'';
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
