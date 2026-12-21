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
 let rows = [],pageIndex=0,refreshTicket=0,area='';
 const atlas=document.getElementById('physio-atlas');
 const get=id=>document.getElementById('physio-'+id),region=get('region'),difficulty=get('difficulty-filter'),scope=get('scope'),equipment=get('no-equipment'),sort=get('sort'),prev=get('catalogue-prev'),next=get('catalogue-next'),count=get('catalogue-count');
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
  el.addEventListener('click',async()=>{
   const wasFocused=document.activeElement===el;
   el.disabled=true;try{await action(el,wasFocused);}catch(e){notify(e.message);}finally{el.disabled=false;}
  });
  return el;
 }
 function render(){
  const focused=document.activeElement;
  list.replaceChildren();
  const matching=PhysioCatalogueFilter.filterRows(rows,{search:search.value,category:filter.value,region:region.value,area,difficulty:difficulty.value,scope:scope.value,noEquipment:equipment.checked,sort:sort.value});
  const page=PhysioCatalogueFilter.page(matching,pageIndex);pageIndex=page.current;count.textContent='Wyniki: '+page.total+' / '+rows.length+' · strona '+(page.current+1)+' z '+page.pages;prev.disabled=page.current===0;next.disabled=page.current+1>=page.pages;
  if(focused===prev&&prev.disabled)(next.disabled?search:next).focus();
  if(focused===next&&next.disabled)(prev.disabled?search:prev).focus();
  if(!matching.length) add(list,'p','Nie znaleziono ćwiczeń.');
  for(const row of page.rows){
   const item=add(list,'article','');item.className='physio-item';
   add(item,'h2',row.title);globalThis.PhysioAtlas?.links(item,row);
   add(item,'p',labels[row.category]||row.category);
   for(const [key,label] of Object.entries({description:'Opis',instructions:'Instrukcja',precautions:'Ostrożność',bodyRegion:'Obszar ciała',equipment:'Sprzęt',mediaReference:'Materiał'})) if(row[key]) add(item,'p',label+': '+row[key]);
   add(item,'p','Serie: '+row.sets+' | Powtórzenia: '+row.repetitions+' | Czas: '+row.durationSeconds+' s | Przerwa: '+row.restSeconds+' s');
   if(row.editable){
    button(item,'Edytuj',()=>{for(const element of form.elements){if(element.name&&Object.hasOwn(row,element.name)) element.value=row[element.name];}globalThis.PhysioAtlas?.fill(row);document.getElementById('physio-editor').open=true;form.elements.title.focus();});
    button(item,'Usuń',async(trigger,wasFocused)=>{
     if(!confirm('Usunąć ćwiczenie?'))return;
     await request('/'+encodeURIComponent(row.id),'DELETE');
     await refresh();
     if(wasFocused&&!trigger.isConnected&&(document.activeElement===document.body||document.activeElement===trigger))search.focus();
    });
    const recipient=add(item,'input','');recipient.placeholder='Identyfikator użytkownika';recipient.setAttribute('aria-label','Identyfikator odbiorcy');
    button(item,'Udostępnij',async()=>{await request('/'+encodeURIComponent(row.id)+'/shares','POST',{recipient:recipient.value.trim()});notify('Udostępniono.');});
    button(item,'Cofnij dostęp',async()=>{await request('/'+encodeURIComponent(row.id)+'/shares','DELETE',{recipient:recipient.value.trim()});notify('Cofnięto dostęp.');});
   }else add(item,'p','Udostępnione – tylko odczyt');
  }
 }
 async function refresh(){const ticket=++refreshTicket;let received;try{received=await request();}catch(e){if(ticket===refreshTicket)throw e;return;}if(ticket!==refreshTicket)return;rows=received;const old=region.value;region.replaceChildren();const all=add(region,'option','Wszystkie');all.value='';for(const value of PhysioCatalogueFilter.regions(rows)){const o=add(region,'option',value);o.value=value;}const oldKey=PhysioCatalogueFilter.normalize(old);const retained=[...region.options].find(o=>PhysioCatalogueFilter.normalize(o.value)===oldKey);if(retained)region.value=retained.value;render();notify('Liczba ćwiczeń: '+rows.length);}
 form.addEventListener('submit',async e=>{
  e.preventDefault();const submit=form.querySelector('button[type=submit]');if(submit.disabled)return;submit.disabled=true;
  try{const exercise=Object.fromEntries(new FormData(form));const id=exercise.id;delete exercise.id;globalThis.PhysioAtlas?.collect(exercise);for(const key of numeric) exercise[key]=Number(exercise[key]);
  await request(id?'/'+encodeURIComponent(id):'',id?'PUT':'POST',{exercise});form.reset();form.elements.id.value='';globalThis.PhysioAtlas?.saved?.();try{await refresh();}catch{notify('Zapisano ćwiczenie, ale nie udało się odświeżyć katalogu.');}}
  catch(e){notify(e.message);}finally{submit.disabled=false;}
 });
 form.addEventListener('reset',()=>{form.elements.id.value='';});
 function chooseArea(value){
  area=value;
  for(const b of atlas.querySelectorAll('button[data-area]'))b.setAttribute('aria-pressed',String(b.dataset.area===area));
  for(const shape of atlas.querySelectorAll('svg [data-area]'))shape.classList.toggle('selected',shape.dataset.area===area);
  pageIndex=0;render();
 }
 atlas.addEventListener('click',e=>{const target=e.target.closest('[data-area]');if(target&&atlas.contains(target))chooseArea(target.dataset.area===area?'':target.dataset.area);});
 const changed=()=>{pageIndex=0;render();};search.addEventListener('input',changed);for(const field of [filter,region,difficulty,scope,equipment,sort])field.addEventListener('change',changed);
 search.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!search.value)return;
  e.preventDefault();search.value='';changed();
 });
 function changePage(delta,button,alternative){
  const wasFocused=document.activeElement===button;
  pageIndex+=delta;render();
  if(wasFocused&&button.disabled&&!alternative.disabled&&document.activeElement!==alternative)alternative.focus();
 }
 prev.addEventListener('click',()=>changePage(-1,prev,next));
 next.addEventListener('click',()=>changePage(1,next,prev));
 get('catalogue-reset').addEventListener('click',()=>{search.value=filter.value=region.value=difficulty.value=scope.value='';equipment.checked=false;sort.value='title';chooseArea('');});
 // Atlas links carry only a region, never the source search text.
 const initialRegion=globalThis.location?.hash;
 if(initialRegion==='#physio-area-arm'||initialRegion==='#physio-area-torso'){
  chooseArea(initialRegion.slice('#physio-area-'.length));
  atlas.open=true;
  atlas.scrollIntoView?.({block:'nearest'});
  try{globalThis.history?.replaceState?.(globalThis.history.state,'',location.pathname+location.search);}catch{/* Navigation may be restricted in an embedded view. */}
 }
 refresh().catch(e=>notify(e.message));
})();
