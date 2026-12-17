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
 function fill(row) {
  for (const field of fields) {
   const selected=new Set((row[field]||[]).filter(valid));
   const ids=new Set([...Object.keys(labels),...selected]);
   form.elements[field].replaceChildren(...Array.from(ids,id=>new Option(label(id),id,false,selected.has(id))));
  }
 }
 function collect(row) {
  for (const field of fields) row[field]=Array.from(form.elements[field].selectedOptions,o=>o.value);
  row.secondaryMuscles=row.secondaryMuscles.filter(id=>!row.primaryMuscles.includes(id));
 }
 function links(parent,row) {
  if (!row) return;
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
 globalThis.PhysioAtlas={fill,collect,links};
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
  } catch {
   status.textContent='Nie udało się odczytać atlasu ćwiczeń.';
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
 if (requested) load.onclick().then(()=>{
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
