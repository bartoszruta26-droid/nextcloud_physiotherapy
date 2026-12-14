/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-app');if(!root)return;
 const file=document.getElementById('physio-import-file'), list=document.getElementById('physio-import-preview'), status=document.getElementById('physio-import-status'), save=document.getElementById('physio-import-save');
 let mapped=[], previewTicket=0;
 file.addEventListener('change',async()=>{
  const ticket=++previewTicket;
  save.disabled=true;
  list.replaceChildren();
  mapped=[];
  status.textContent='';
  const f=file.files[0];
  if(!f)return;
  try{
   if(f.size>10000000)throw new Error('Limit 10 MB');
   const text=await f.text();
   if(ticket!==previewTicket)return;
   const data=JSON.parse(text);
   if(!Array.isArray(data)||data.length>5000)throw new Error('Oczekiwano tablicy do 5000 rekordów');
   let rejected=0;
   for(const record of data){try{mapped.push(PhysioImport.map(record));}catch(e){rejected++;}}
   for(const item of mapped){
    const label=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';
    label.append(check,document.createTextNode(' '+item.title+' – '+item.bodyRegion));
    list.append(label);
    item.selected=check;
   }
   status.textContent='Poprawnych: '+mapped.length+'; odrzuconych: '+rejected+'. Wybierz maksymalnie 100 ćwiczeń do importu.';
   save.disabled=!mapped.length;
  }catch(e){if(ticket===previewTicket)status.textContent=e.message;}
 });
 save.addEventListener('click',async()=>{const chosen=mapped.filter(x=>x.selected.checked);if(!chosen.length||chosen.length>100){status.textContent='Wybierz 1–100 ćwiczeń';return;}save.disabled=true;let done=0;try{for(const entry of chosen){const {selected,...exercise}=entry;const response=await fetch(root.dataset.api,{method:'POST',credentials:'same-origin',headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},body:JSON.stringify({exercise})});if(!response.ok)throw new Error('HTTP '+response.status);selected.checked=false;selected.disabled=true;done++;}status.textContent='Zaimportowano '+done+' ćwiczeń. Odśwież stronę, aby zobaczyć katalog.';}catch(e){status.textContent='Zapisano '+done+'; przerwano: '+e.message;}finally{save.disabled=false;}});
})();