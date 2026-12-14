/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root = document.getElementById('physio-app');
 if (!root) return;
 const api = root.dataset.api;
 const list = document.getElementById('physio-list');
 const form = document.getElementById('physio-form');
 const search = document.getElementById('physio-search');
 const filter = document.getElementById('physio-filter');
 const status = document.getElementById('physio-status');
 let rows = [];
 const labels = {gymnastics:'Gimnastyka',fitness:'Fitness',rehabilitation:'Rehabilitacja'};
 const numeric = ['sets','repetitions','durationSeconds','restSeconds'];
 const notify = msg => {status.textContent = msg;};
 async function request(path='', method='GET', data) {
  const headers = {Accept:'application/json',requesttoken:OC.requestToken};
  if(data!==undefined) headers['Content-Type']='application/json';
  const response=await fetch(api+path,{method,headers,credentials:'same-origin',body:data===undefined?undefined:JSON.stringify(data)});
  if(!response.ok) throw new Error('Błąd HTTP '+response.status);
  return response.json();
 }
 function add(parent, tag, text) {const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;}
 function button(parent, text, action) {
  const el=add(parent,'button',text);el.type='button';
  el.addEventListener('click',async()=>{el.disabled=true;try{await action();}catch(e){notify(e.message);}finally{el.disabled=false;}});
  return el;
 }
 function render(){
  list.replaceChildren();
  const term=search.value.toLocaleLowerCase();
  const matching=rows.filter(r=>(!filter.value||r.category===filter.value)&&[r.title,r.description,r.bodyRegion,r.equipment].join(' ').toLocaleLowerCase().includes(term));
  if(!matching.length) add(list,'p','Nie znaleziono ćwiczeń.');
  for(const row of matching){
   const item=add(list,'article','');item.className='physio-item';
   add(item,'h2',row.title);
   add(item,'p',labels[row.category]||row.category);
   for(const [key,label] of Object.entries({description:'Opis',instructions:'Instrukcja',precautions:'Ostrożność',bodyRegion:'Obszar ciała',equipment:'Sprzęt',mediaReference:'Materiał'})) if(row[key]) add(item,'p',label+': '+row[key]);
   add(item,'p','Serie: '+row.sets+' | Powtórzenia: '+row.repetitions+' | Czas: '+row.durationSeconds+' s | Przerwa: '+row.restSeconds+' s');
   if(row.editable){
    button(item,'Edytuj',()=>{for(const element of form.elements){if(element.name&&Object.hasOwn(row,element.name)) element.value=row[element.name];}document.getElementById('physio-editor').open=true;form.elements.title.focus();});
    button(item,'Usuń',async()=>{if(confirm('Usunąć ćwiczenie?')){await request('/'+encodeURIComponent(row.id),'DELETE');await refresh();}});
    const recipient=add(item,'input','');recipient.placeholder='Identyfikator użytkownika';recipient.setAttribute('aria-label','Identyfikator odbiorcy');
    button(item,'Udostępnij',async()=>{await request('/'+encodeURIComponent(row.id)+'/shares','POST',{recipient:recipient.value.trim()});notify('Udostępniono.');});
    button(item,'Cofnij dostęp',async()=>{await request('/'+encodeURIComponent(row.id)+'/shares','DELETE',{recipient:recipient.value.trim()});notify('Cofnięto dostęp.');});
   }else add(item,'p','Udostępnione – tylko odczyt');
  }
 }
 async function refresh(){rows=await request();render();notify('Liczba ćwiczeń: '+rows.length);}
 form.addEventListener('submit',async e=>{
  e.preventDefault();const submit=form.querySelector('button[type=submit]');submit.disabled=true;
  try{const exercise=Object.fromEntries(new FormData(form));const id=exercise.id;delete exercise.id;for(const key of numeric) exercise[key]=Number(exercise[key]);
  await request(id?'/'+encodeURIComponent(id):'',id?'PUT':'POST',{exercise});form.reset();form.elements.id.value='';await refresh();}
  catch(e){notify(e.message);}finally{submit.disabled=false;}
 });
 form.addEventListener('reset',()=>{form.elements.id.value='';});
 search.addEventListener('input',render);filter.addEventListener('change',render);
 refresh().catch(e=>notify(e.message));
})();