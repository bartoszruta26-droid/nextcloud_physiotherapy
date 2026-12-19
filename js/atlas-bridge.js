/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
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
 const nav=document.getElementById('physio-links');
 const form=document.getElementById('physio-form');
 if (!nav || !form) return;
 const fields=['primaryMuscles','secondaryMuscles'];
 const valid=id=>typeof id==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && id.length<=100;
 const label=id=>Object.hasOwn(labels,id) ? labels[id][1] : id;
 const structures=form.elements.structures;
 const catalogue=new Map(Array.from(structures?.options||[],o=>[o.value,o]));
 function fill(row) {
  const chosen=new Set(row.structures||[]);
  for(const [key,option] of catalogue) option.selected=chosen.has(key);
  for (const field of fields) {
   const selected=new Set((row[field]||[]).filter(valid));
   const ids=new Set([...Object.keys(labels),...selected]);
   form.elements[field].replaceChildren(...Array.from(ids,id=>new Option(label(id),id,false,selected.has(id))));
  }
 }
 function collect(row) {
  if(structures) row.structures=Array.from(structures.selectedOptions,o=>o.value);
  for (const field of fields) row[field]=Array.from(form.elements[field].selectedOptions,o=>o.value);
  row.secondaryMuscles=row.secondaryMuscles.filter(id=>!row.primaryMuscles.includes(id));
 }
 function links(parent,row) {
  if (!row) return;
  for(const id of row.structures||[]){
   const option=catalogue.get(id);
   if(!option)continue;
   const line=document.createElement('p');
   line.textContent=option.textContent;
   for(const key of ['anatomy','exercise']){
    const base=nav.querySelector('[data-atlas="'+key+'"]');
    if(!base)continue;
    const url=new URL(base.href);
    if(url.origin!==location.origin)continue;
    if(key==='anatomy')url.hash='structures='+option.dataset.models;
    else url.searchParams.set('structure',id);
    const link=document.createElement('a');
    link.href=url.href;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.textContent=key==='anatomy'?'Modele 3D':'Ćwiczenia';
    line.append(' · ',link);
   }
   parent.append(line);
  }
  for (const field of fields) {
   for (const id of (row[field]||[]).filter(valid)) {
    const line=document.createElement('p');
    line.textContent=(field==='primaryMuscles'?'Główny: ':'Pomocniczy: ')+label(id);
    for (const key of ['anatomy','exercise']) {
     const base=nav.querySelector('[data-atlas="'+key+'"]');
     if (!base || (key==='anatomy' && !Object.hasOwn(labels,id))) continue;
     const url=new URL(base.href);
     if (url.origin!==location.origin) continue;
     if (key==='anatomy') url.searchParams.set('q',labels[id][0]);
     else url.searchParams.set('muscle',id);
     const link=document.createElement('a');
     link.href=url.href;
     link.target='_blank';
     link.rel='noopener noreferrer';
     link.textContent=key==='anatomy'?'Anatomia':'Ćwiczenia';
     line.append(' · ',link);
    }
    parent.append(line);
   }
  }
 }
 function planPicker(update){
  const panel=document.getElementById('physio-plan-muscles');
  if(!panel) return;
  const muscle=panel.querySelector('select'), info=panel.querySelector('output');
  const pick=panel.querySelector('#physio-pick-model');
  const joints=panel.querySelector('[data-plan-structures]');
  const preview=panel.querySelector('[data-view-structures]');
  if(joints){
   for(const [key,option] of catalogue)joints.add(new Option(option.textContent,key));
   joints.onchange=update;
   panel.querySelector('[data-clear-structures]').onclick=()=>{
    for(const option of joints.options)option.selected=false;
    update();
   };
  }
  function showModels(selected){
   if(!preview)return;
   preview.hidden=true;
   preview.removeAttribute('href');
   const atlas=nav.querySelector('[data-atlas="anatomy"]');
   if(!atlas||!selected.size)return;
   const models=new Set();
   for(const key of selected){
    for(const id of catalogue.get(key).dataset.models.split(',')){
     if(/^FJ[0-9]{4}M?$/.test(id))models.add(id);
    }
   }
   if(!models.size)return;
   const url=new URL(atlas.href,location.href);
   if(url.origin!==location.origin)return;
   url.hash='structures='+[...models].join(',');
   preview.href=url.href;
   preview.hidden=false;
  }
  for(const id of Object.keys(labels).sort((a,b)=>label(a).localeCompare(label(b),'pl'))) {
   muscle.add(new Option(label(id),id));
  }
  const query=panel.querySelector('[data-plan-query]');
  const source=panel.querySelector('[data-plan-source]');
  const clear=panel.querySelector('[data-plan-clear]');
  const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l');
  if(query){
   query.oninput=update;
   query.onkeydown=e=>{if(e.key==='Enter' && !e.isComposing)e.preventDefault()};
  }
  if(source)source.onchange=update;
  if(clear)clear.onclick=()=>{
   muscle.value='';
   if(query)query.value='';
   if(source)source.value='';
   if(joints)for(const option of joints.options)option.selected=false;
   update();
  };
  muscle.onchange=update;
  let groupOption;
  function selectMuscles(raw){
   if(typeof raw!=='string'||raw.length>8192)return false;
   const ids=[...new Set(raw.split(','))];
   if(!ids.every(id=>Object.hasOwn(labels,id)))return false;
   const key=ids.join(',');
   if(ids.length>1){
    if(!groupOption){
     groupOption=new Option('','');
     muscle.add(groupOption);
    }
    groupOption.text='Dowolny z wybranych ('+ids.length+'): '+ids.map(label).join(', ');
    groupOption.value=key;
   }
   muscle.value=key;
   return true;
  }
  function applySelection(id,raw){
   if(raw===undefined)return selectMuscles(id);
   if(!joints || typeof raw!=='string' || raw.length>4096)return false;
   const keys=new Set(raw.split(','));
   if(![...keys].every(key=>catalogue.has(key)))return false;
   if(id!=='' && !selectMuscles(id))return false;
   if(id==='')muscle.value='';
   for(const option of joints.options)option.selected=keys.has(option.value);
   return true;
  }
  function choose(id,structures){
   if(!applySelection(id,structures))return;
   update();
   panel.scrollIntoView({block:'center'});
   muscle.focus();
  }
  const initial=/^#plan-muscle-([a-z0-9,-]*)(?:&structures=([a-z0-9,-]+))?$/.exec(location.hash);
  if(initial && applySelection(initial[1],initial[2])) {
   panel.scrollIntoView({block:'center'});
  }
  if(pick){
   let child=null;
   pick.onclick=()=>{
    const url=new URL(nav.querySelector('[data-atlas="anatomy"]').href);
    if(url.origin!==location.origin)return;
    url.hash='choose-for-plan';
    child=window.open(url.href,'_blank');
    if(!child)info.textContent='Przeglądarka zablokowała otwarcie atlasu. Wybierz mięsień z listy.';
   };
   window.addEventListener('message',event=>{
    if(!child || event.source!==child || event.origin!==location.origin || event.data?.type!=='physio-select-muscle')return;
    choose(event.data.muscle,event.data.structures);
   });
  }
  return rows=>{
   const ids=new Set(muscle.value.split(','));
   const selected=new Set(Array.from(joints?.selectedOptions||[],o=>o.value).filter(key=>catalogue.has(key)));
   showModels(selected);
   const scoped=selected.size ? rows.filter(row=>Array.isArray(row.structures)&&row.structures.some(key=>selected.has(key))) : rows;
   const terms=normalize(query?.value||'').split(/\s+/).filter(Boolean);
   const matches=scoped.filter(row=>{
    if(source?.value && (row.fromAtlas===true)!==(source.value==='atlas'))return false;
    if(muscle.value && !fields.some(f=>Array.isArray(row[f]) && row[f].some(id=>ids.has(id))))return false;
    if(!terms.length)return true;
    const title=normalize(row.title||'');
    return terms.every(term=>title.includes(term));
   });
   const atlasCount=matches.reduce((n,row)=>n+Number(row.fromAtlas===true),0);
   info.textContent=matches.length ? 'Pasujące ćwiczenia: '+matches.length+
    (source?' · Fizjoterapia: '+(matches.length-atlasCount)+' · Atlas: '+atlasCount:'')
    : 'Brak pasujących ćwiczeń. Zmień lub wyczyść filtry.';
   return matches;
  };
 }
 globalThis.PhysioAtlas={fill,collect,links,planPicker};
 fill({});
 if (!nav.dataset.api) return;
 const load=nav.querySelector('[data-load]'), copy=nav.querySelector('[data-copy]');
 const select=nav.querySelector('select'), status=nav.querySelector('output');
 let rows=[];
 load.onclick=async()=>{
  load.disabled=true;
  copy.hidden=select.hidden=true;
  rows=[];
  status.textContent='Wczytywanie…';
  try {
   const url=new URL(nav.dataset.api,location.href);
   if (url.origin!==location.origin) throw Error();
   const response=await fetch(url,{headers:{Accept:'application/json',requesttoken:OC.requestToken},credentials:'same-origin',redirect:'error'});
   if (!response.ok) throw Error();
   const data=await response.json();
   if (!Array.isArray(data)) throw Error();
   rows=data.filter(x=>x?.editable===true && typeof x.title==='string' && fields.every(f=>Array.isArray(x[f]) && x[f].every(valid)));
   select.replaceChildren(...rows.map((x,i)=>new Option(x.title,String(i))));
   copy.hidden=select.hidden=!rows.length;
   status.textContent=rows.length?'Własne ćwiczenia: '+rows.length:'Brak własnych ćwiczeń w atlasie.';
   return true;
  } catch {
   status.textContent='Nie udało się odczytać atlasu ćwiczeń.';
   return false;
  } finally { load.disabled=false; }
 };
 copy.onclick=()=>{
  const row=rows[select.selectedIndex];
  if (!row || form.querySelector('[type=submit]').disabled) return;
  if (!confirm('Zastąpić zawartość formularza kopią ćwiczenia? Kopia zostanie zapisana dopiero po wybraniu „Zapisz”.')) return;
  form.reset();
  form.elements.id.value='';
  for (const field of ['title','description','bodyRegion','instructions','precautions','difficulty','equipment','mediaReference','sets','repetitions','durationSeconds','restSeconds']) {
   if (row[field]!=null) form.elements[field].value=row[field];
  }
  const category=form.elements.category;
  category.value=row.category;
  const missing=!category.value;
  category.required=true;
  fill(row);
  document.getElementById('physio-editor').open=true;
  status.textContent=missing?'Wybierz kategorię dla kopii.':'Sprawdź dane i zapisz kopię.';
  (missing?category:form.elements.title).focus();
 };
 const requested=/^#atlas-copy-([a-f0-9]{32})$/.exec(location.hash);
 if (requested) load.onclick().then(loaded=>{
  if(!loaded)return;
  const index=rows.findIndex(x=>x.id===requested[1]);
  if(index<0){
   copy.hidden=true;
   status.textContent='Wskazane ćwiczenie nie jest dostępne. Wczytaj ponownie własny katalog.';
   return;
  }
  select.selectedIndex=index;
  copy.focus();
 });
})();
