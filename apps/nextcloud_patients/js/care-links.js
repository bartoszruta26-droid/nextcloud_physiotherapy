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
 "obliquus-capitis-inferior": ["Obliquus capitis inferior","Mięsień skośny dolny głowy"],
 "obliquus-capitis-superior": ["Obliquus capitis superior","Mięsień skośny górny głowy"],
 "rectus-capitis-posterior-major": ["Rectus capitis posterior major","Mięsień prosty tylny większy głowy"],
 "rectus-capitis-posterior-minor": ["Rectus capitis posterior minor","Mięsień prosty tylny mniejszy głowy"],
 "rectus-capitis-lateralis": ["Rectus capitis lateralis","Mięsień prosty boczny głowy"],
 "longus-capitis": ["Longus capitis","Mięsień długi głowy"],
 "scalenus-anterior": ["Scalenus anterior","Mięsień pochyły przedni"],
 "scalenus-medius": ["Scalenus medius","Mięsień pochyły środkowy"],
 "scalenus-posterior": ["Scalenus posterior","Mięsień pochyły tylny"],
 "sternocleidomastoid": ["Sternocleidomastoid","Mięsień mostkowo-obojczykowo-sutkowy"],
 "longissimus-capitis": ["Longissimus capitis","Mięsień najdłuższy głowy"],
 "longissimus-cervicis": ["Longissimus cervicis","Mięsień najdłuższy szyi"],
 "semispinalis-capitis": ["Semispinalis capitis","Mięsień półkolcowy głowy"],
 "splenius-capitis": ["Splenius capitis","Mięsień płatowaty głowy"],
 "splenius-cervicis": ["Splenius cervicis","Mięsień płatowaty szyi"],
 "levator-scapulae": ["Levator scapulae","Mięsień dźwigacz łopatki"],
 "serratus-anterior": ["Serratus anterior","Mięsień zębaty przedni"],
 "subclavius": ["Subclavius","Mięsień podobojczykowy"],
 "anconeus": ["Anconeus","Mięsień łokciowy"],
 "coracobrachialis": ["Coracobrachialis","Mięsień kruczo-ramienny"],
 "supinator": ["Supinator","Mięsień odwracacz"],
 "extensor-carpi-radialis-brevis": ["Extensor carpi radialis brevis","Mięsień prostownik promieniowy krótki nadgarstka"],
 "extensor-carpi-radialis-longus": ["Extensor carpi radialis longus","Mięsień prostownik promieniowy długi nadgarstka"],
 "extensor-digiti-minimi": ["Extensor digiti minimi","Mięsień prostownik palca małego"],
 "extensor-digitorum": ["Extensor digitorum","Mięsień prostownik palców"],
 "extensor-indicis": ["Extensor indicis","Mięsień prostownik wskaziciela"],
 "gluteus-minimus": ["Gluteus minimus","Mięsień pośladkowy mały"],
 "iliacus": ["Iliacus","Mięsień biodrowy"],
 "piriformis": ["Piriformis","Mięsień gruszkowaty"],
 "sartorius": ["Sartorius","Mięsień krawiecki"],
 "vastus-intermedius": ["Vastus intermedius","Mięsień obszerny pośredni"],
 "vastus-lateralis": ["Vastus lateralis","Mięsień obszerny boczny"],
 "vastus-medialis": ["Vastus medialis","Mięsień obszerny przyśrodkowy"],
 "tibialis-posterior": ["Tibialis posterior","Mięsień piszczelowy tylny"],
 "flexor-hallucis-brevis": ["Flexor hallucis brevis","Mięsień zginacz krótki palucha"],
 "adductor-hallucis": ["Adductor hallucis","Mięsień przywodziciel palucha"],
 "abductor-hallucis": ["Abductor hallucis","Mięsień odwodziciel palucha"],
 "extensor-digitorum-longus": ["Extensor digitorum longus","Mięsień prostownik długi palców"],
 "extensor-hallucis-brevis": ["Extensor hallucis brevis","Mięsień prostownik krótki palucha"],
 "extensor-hallucis-longus": ["Extensor hallucis longus","Mięsień prostownik długi palucha"],
 "flexor-digitorum-longus": ["Flexor digitorum longus","Mięsień zginacz długi palców"],
 "flexor-hallucis-longus": ["Flexor hallucis longus","Mięsień zginacz długi palucha"],
 "fibularis-brevis": ["Fibularis brevis","Mięsień strzałkowy krótki"],
 "fibularis-longus": ["Fibularis longus","Mięsień strzałkowy długi"],
 "fibularis-tertius": ["Fibularis tertius","Mięsień strzałkowy trzeci"],
 "plantaris": ["Plantaris","Mięsień podeszwowy"],
 "popliteus": ["Popliteus","Mięsień podkolanowy"],
 "biceps-femoris": ["Biceps femoris","Mięsień dwugłowy uda"],
 "gracilis": ["Gracilis","Mięsień smukły"],
 "semimembranosus": ["Semimembranosus","Mięsień półbłoniasty"],
 "semitendinosus": ["Semitendinosus","Mięsień półścięgnisty"],
 "adductor-brevis": ["Adductor brevis","Mięsień przywodziciel krótki"],
 "adductor-longus": ["Adductor longus","Mięsień przywodziciel długi"],
 "adductor-magnus": ["Adductor magnus","Mięsień przywodziciel wielki"],
 "adductor-minimus": ["Adductor minimus","Mięsień przywodziciel najmniejszy"],
 "pectineus": ["Pectineus","Mięsień grzebieniowy"],
 "gemellus-inferior": ["Gemellus inferior","Mięsień bliźniaczy dolny"],
 "gemellus-superior": ["Gemellus superior","Mięsień bliźniaczy górny"],
 "obturator-externus": ["Obturator externus","Mięsień zasłaniacz zewnętrzny"],
 "obturator-internus": ["Obturator internus","Mięsień zasłaniacz wewnętrzny"],
 "quadratus-femoris": ["Quadratus femoris","Mięsień czworoboczny uda"],
 "flexor-digitorum-brevis": ["Flexor digitorum brevis","Mięsień zginacz krótki palców"],
 "psoas-major": ["Psoas major","Mięsień lędźwiowy większy"],
 "tensor-fasciae-latae": ["Tensor fasciae latae","Mięsień napinacz powięzi szerokiej"],
 "adductor-pollicis": ["Adductor pollicis","Mięsień przywodziciel kciuka"],
 "abductor-pollicis-brevis": ["Abductor pollicis brevis","Mięsień odwodziciel krótki kciuka"],
 "abductor-pollicis-longus": ["Abductor pollicis longus","Mięsień odwodziciel długi kciuka"],
 "opponens-pollicis": ["Opponens pollicis","Mięsień przeciwstawiacz kciuka"],
 "extensor-pollicis-brevis": ["Extensor pollicis brevis","Mięsień prostownik krótki kciuka"],
 "extensor-pollicis-longus": ["Extensor pollicis longus","Mięsień prostownik długi kciuka"],
 "flexor-carpi-radialis": ["Flexor carpi radialis","Mięsień zginacz promieniowy nadgarstka"],
 "flexor-digitorum-profundus": ["Flexor digitorum profundus","Mięsień zginacz głęboki palców"],
 "flexor-pollicis-longus": ["Flexor pollicis longus","Mięsień zginacz długi kciuka"],
 "iliocostalis-cervicis": ["Iliocostalis cervicis","Mięsień biodrowo-żebrowy szyi"],
 "iliocostalis-lumborum": ["Iliocostalis lumborum","Mięsień biodrowo-żebrowy lędźwi"],
 "iliocostalis-thoracis": ["Iliocostalis thoracis","Mięsień biodrowo-żebrowy klatki piersiowej"],
 "longissimus-thoracis": ["Longissimus thoracis","Mięsień najdłuższy klatki piersiowej"],
 "semispinalis-thoracis": ["Semispinalis thoracis","Mięsień półkolcowy klatki piersiowej"],
 "palmaris-longus": ["Palmaris longus","Mięsień długi dłoniowy"],
 "pronator-quadratus": ["Pronator quadratus","Mięsień nawrotny czworoboczny"],
 "serratus-posterior-inferior": ["Serratus posterior inferior","Mięsień zębaty tylny dolny"],
 "serratus-posterior-superior": ["Serratus posterior superior","Mięsień zębaty tylny górny"],
 "spinalis-thoracis": ["Spinalis thoracis","Mięsień kolcowy klatki piersiowej"],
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
 const detach=get('detach'), sources=get('sources');
 let request,plans=[],loaded=false;
 function sourceRef(plan){
  return typeof plan?.id==='string' && /^[a-f0-9]{32}$/.test(plan.id) &&
   Number.isSafeInteger(plan.revision) && plan.revision>0 && plan.revision<=9999999999
   ? plan.id+':'+plan.revision : null;
 }
 const currentTarget=()=>form.querySelector('[data-detail="homeExercises"]');
 function renderSources(){
  const target=currentTarget();
  const refs=target?.sourcePlans||[];
  detach.hidden=sources.hidden=!refs.length;
  sources.replaceChildren();
  refs.forEach((ref,i)=>{
   const [id,revision]=ref.split(':');
   const plan=plans.find(p=>p.id===id);
   const name=plan?.title || 'Konspekt '+(i+1);
   const note=!loaded?'':!plan?' · brak na liście':sourceRef(plan)===ref?' · wersja zgodna':' · sprawdź wersję '+plan.revision;
   const row=document.createElement('p');
   row.textContent=name+' · wersja '+revision+note+' ';
   const button=document.createElement('button');
   button.type='button';
   button.textContent='Odłącz i zachowaj tekst';
   button.onclick=()=>{
    if(target===currentTarget() && target.sourcePlans?.includes(ref))disconnect(target,ref);
   };
   row.append(button);
   sources.append(row);
  });
 }
 function disconnect(target,ref){
  if(!target)return;
  const remaining=ref ? (target.sourcePlans||[]).filter(value=>value!==ref) : [];
  if(remaining.length)target.sourcePlans=remaining;
  else delete target.sourcePlans;
  renderSources();
  selector.onchange();
  status.textContent='Odłączono powiązanie. Tekst zaleceń pozostał bez zmian.';
  target.dispatchEvent(new Event('input',{bubbles:true}));
  // The source controls were removed or hidden; keep keyboard focus in this draft.
  if(target===currentTarget())target.focus();
 }
 detach.onclick=()=>disconnect(currentTarget());
 function reset(){
  sources.replaceChildren();
  sources.hidden=detach.hidden=true;
  loaded=false;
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
  const duplicate=currentTarget()?.sourcePlans?.includes(sourceRef(plan));
  insert.disabled=!preview.textContent || Boolean(duplicate);
  status.textContent=duplicate?'Ta wersja konspektu jest już powiązana ze szkicem.':'';
 };
 load.onclick=async()=>{
  if(form.elements.kind.value!=='recommendation' || !panel.dataset.plans)return;
  request?.abort();
  const token=request=new AbortController();
  load.disabled=true;
  selector.hidden=true;
  plans=[];
  loaded=false;
  renderSources();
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
   loaded=true;
   renderSources();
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
  const source=plans[selector.selectedIndex-1];
  if(!source || describe(source.items)!==preview.textContent)return;
  const ref=sourceRef(source);
  if(ref && target.sourcePlans?.includes(ref))return;
  const next=[target.value,preview.textContent].filter(Boolean).join('\n');
  if(next.length>target.maxLength){
   status.textContent='Przekroczono limit pola. Nie zmieniono szkicu.';
   return;
  }
  if(ref){
   const refs=new Set(target.sourcePlans||[]);
   refs.add(ref);
   if(refs.size>10){status.textContent='Limit 10 konspektów w jednym wpisie.';return;}
   target.sourcePlans=[...refs];
   renderSources();
  }
  target.value=next;
  target.dispatchEvent(new Event('input',{bubbles:true}));
  insert.disabled=true;
  status.textContent='Dopisano do szkicu. Sprawdź treść przed zapisaniem wpisu.';
  target.focus();
 };
})();
