/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const panel=document.getElementById('care-links');
 if(!panel)return;
 const labels = {
 "latissimus-dorsi": [
  "Latissimus dorsi",
  "Mięsień najszerszy grzbietu"
 ],
 "pectoralis-major": [
  "Pectoralis major",
  "Mięsień piersiowy większy"
 ],
 "pectoralis-minor": [
  "Pectoralis minor",
  "Mięsień piersiowy mniejszy"
 ],
 "brachialis": [
  "Brachialis",
  "Mięsień ramienny"
 ],
 "brachioradialis": [
  "Brachioradialis",
  "Mięsień ramienno-promieniowy"
 ],
 "rhomboid-major": [
  "Rhomboid major",
  "Mięsień równoległoboczny większy"
 ],
 "rhomboid-minor": [
  "Rhomboid minor",
  "Mięsień równoległoboczny mniejszy"
 ],
 "teres-major": [
  "Teres major",
  "Mięsień obły większy"
 ],
 "teres-minor": [
  "Teres minor",
  "Mięsień obły mniejszy"
 ],
 "subscapularis": [
  "Subscapularis",
  "Mięsień podłopatkowy"
 ],
 "deltoid": [
  "Deltoid",
  "Mięsień naramienny"
 ],
 "biceps-brachii": [
  "Biceps brachii",
  "Mięsień dwugłowy ramienia"
 ],
 "triceps-brachii": [
  "Triceps brachii",
  "Mięsień trójgłowy ramienia"
 ],
 "trapezius": [
  "Trapezius",
  "Mięsień czworoboczny"
 ],
 "gluteus-maximus": [
  "Gluteus maximus",
  "Mięsień pośladkowy wielki"
 ],
 "rectus-femoris": [
  "Rectus femoris",
  "Mięsień prosty uda"
 ],
 "gastrocnemius": [
  "Gastrocnemius",
  "Mięsień brzuchaty łydki"
 ],
 "soleus": [
  "Soleus",
  "Mięsień płaszczkowaty"
 ],
 "tibialis-anterior": [
  "Tibialis anterior",
  "Mięsień piszczelowy przedni"
 ],
 "gluteus-medius": [
  "Gluteus medius",
  "Mięsień pośladkowy średni"
 ],
 "supraspinatus": [
  "Supraspinatus",
  "Mięsień nadgrzebieniowy"
 ],
 "infraspinatus": [
  "Infraspinatus",
  "Mięsień podgrzebieniowy"
 ]
};
 const get=key=>panel.querySelector('[data-'+key+']');
 const form=document.getElementById('medical-form');
 const muscle=get('muscle'), selector=get('plan'), preview=get('preview');
 const load=get('load'), insert=get('insert'), status=panel.querySelector('output');
 const links=Array.from(panel.querySelectorAll('a[data-app]'),link=>[link,link.href]);
 for(const id of Object.keys(labels).sort((a,b)=>labels[a][1].localeCompare(labels[b][1],'pl'))){
  muscle.add(new Option(labels[id][1],id));
 }
 muscle.onchange=()=>{
  const id=muscle.value;
  for(const [link,base] of links){
   const url=new URL(base);
   if(Object.hasOwn(labels,id)){
    if(link.dataset.app==='anatomy')url.searchParams.set('q',labels[id][0]);
    if(link.dataset.app==='exercise')url.searchParams.set('muscle',id);
    if(link.dataset.app==='physio')url.hash='plan-muscle-'+id;
   }
   link.href=url.href;
  }
 };
 const detach=get('detach');
 detach.onclick=()=>{
  const target=form.querySelector('[data-detail="homeExercises"]');
  if(target)delete target.sourcePlans;
  detach.hidden=true;
  status.textContent='Odłączono konspekty. Sprawdź treść zaleceń przed zapisem.';
 };
 let request,plans=[];
 function reset(){
  detach.hidden=true;
  request?.abort();
  plans=[];
  selector.replaceChildren();
  selector.hidden=true;
  load.disabled=false;
  insert.disabled=true;
  preview.textContent=status.textContent='';
  muscle.value='';
  muscle.onchange();
  panel.open=false;
  get('recommendations').hidden=!panel.dataset.plans || form.elements.kind.value!=='recommendation';
 }
 function showSources(parent,refs){
  const physio=links.find(([link])=>link.dataset.app==='physio');
  if(!Array.isArray(refs))return;
  refs.forEach((ref,i)=>{
   if(typeof ref!=='string'||!/^[a-f0-9]{32}:[1-9][0-9]{0,9}$/.test(ref))return;
   const node=document.createElement(physio?'a':'p');
   node.textContent='Konspekt '+(i+1)+' · wersja '+ref.split(':')[1]+' ';
   if(physio){
    const url=new URL(physio[1],location.href);
    url.hash='plan-source-'+ref;
    node.href=url.href;
    node.target='_blank';
    node.rel='noopener noreferrer';
   }
   parent.append(node);
  });
 }
 globalThis.PatientCareLinks={reset,showSources};
 reset();
 function describe(items){
  const units={sets:'serie',repetitions:'powtórzenia',durationSeconds:'czas (s)',restSeconds:'przerwa (s)'};
  return items.map((item,i)=>{
   const values=Object.entries(units).filter(([key])=>item[key]>0).map(([key,title])=>title+': '+item[key]);
   return [String(i+1)+'. '+item.title,...values,item.precautions?'Ostrożność: '+item.precautions:''].filter(Boolean).join(' · ');
  }).join('\n');
 }
 selector.onchange=()=>{
  const plan=plans[selector.selectedIndex-1];
  preview.textContent=plan?describe(plan.items):'';
  insert.disabled=!preview.textContent;
  status.textContent='';
 };
 load.onclick=async()=>{
  if(form.elements.kind.value!=='recommendation' || !panel.dataset.plans)return;
  request?.abort();
  const token=request=new AbortController();
  load.disabled=true;
  selector.hidden=true;
  plans=[];
  selector.onchange();
  status.textContent='Wczytywanie…';
  try{
   const url=new URL(panel.dataset.plans,location.href);
   if(url.origin!==location.origin)throw Error();
   const response=await fetch(url,{headers:{Accept:'application/json',requesttoken:OC.requestToken},cache:'no-store',credentials:'same-origin',redirect:'error',signal:token.signal});
   if(!response.ok)throw Error();
   const rows=await response.json();
   if(token.signal.aborted)return;
   if(!Array.isArray(rows))throw Error();
   plans=rows.filter(p=>typeof p?.title==='string' && Array.isArray(p.items) && p.items.length);
   selector.replaceChildren(new Option('Wybierz konspekt',''),...plans.map((p,i)=>new Option(p.title+' · wersja '+p.revision,String(i))));
   selector.hidden=!plans.length;
   status.textContent=plans.length?'':'Brak własnych konspektów.';
  }catch{
   if(!token.signal.aborted)status.textContent='Nie udało się wczytać konspektów.';
  }finally{if(!token.signal.aborted)load.disabled=false;}
 };
 insert.onclick=()=>{
  const target=form.querySelector('[data-detail="homeExercises"]');
  if(!target || form.hidden || form.elements.kind.value!=='recommendation' || !preview.textContent || insert.disabled)return;
  const next=[target.value,preview.textContent].filter(Boolean).join('\n');
  if(next.length>target.maxLength){
   status.textContent='Przekroczono limit pola. Nie zmieniono szkicu.';
   return;
  }
  const source=plans[selector.selectedIndex-1];
  if(source && /^[a-f0-9]{32}$/.test(source.id) && Number.isSafeInteger(source.revision) && source.revision>0){
   const refs=new Set(target.sourcePlans||[]);
   refs.add(source.id+':'+source.revision);
   if(refs.size>10){status.textContent='Limit 10 konspektów w jednym wpisie.';return;}
   target.sourcePlans=[...refs];
   detach.hidden=false;
  }
  target.value=next;
  target.dispatchEvent(new Event('input',{bubbles:true}));
  insert.disabled=true;
  status.textContent='Dopisano do szkicu. Sprawdź treść przed zapisaniem wpisu.';
  target.focus();
 };
})();
