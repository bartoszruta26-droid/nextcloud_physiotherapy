(() => {
 'use strict';
 const panel=document.getElementById('therapy-history');
 if(!panel)return;
 const body=panel.querySelector('[data-results]'),status=panel.querySelector('output'),next=panel.querySelector('[data-next]'),prev=panel.querySelector('[data-prev]');
 let patient=null,offset=0,request=null;
 function reset(id=null){
  request?.abort();patient=id;offset=0;body.replaceChildren();status.textContent='';next.disabled=prev.disabled=true;panel.open=false;
 }
 function add(parent,tag,value){const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;}
 async function load(page){
  if(!/^[a-f0-9]{32}$/.test(patient||''))return;
  request?.abort();const token=request=new AbortController();
  body.replaceChildren();next.disabled=prev.disabled=true;status.textContent='Wczytywanie…';
  try{
   const url=new URL(panel.dataset.url.replace('PATIENTID',patient),location.href);
   if(url.origin!==location.origin)throw Error();
   url.searchParams.set('offset',String(page));
   const response=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json',requesttoken:OC.requestToken},signal:token.signal});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(token.signal.aborted)return;
   if(!Array.isArray(data.items)||data.items.length>50)throw Error();
   for(const row of data.items){
    const s=row.session;
    if(!s||!Array.isArray(s.items))throw Error();
    const card=add(body,'article','');
    add(card,'h4',new Date(row.createdAt*1000).toLocaleString('pl-PL')+' — '+(s.status==='completed'?'Ukończona':'Przerwana'));
    add(card,'p','Wersja programu: '+row.revision+' · Ćwiczenia: '+s.items.filter(i=>i.completed).length+'/'+s.plannedCount);
    add(card,'p','Ból przed: '+(s.painBefore??'—')+' · po: '+(s.painAfter??'—'));
    if(s.comment)add(card,'p',s.comment);
    const list=add(card,'ul','');
    for(const i of s.items)add(list,'li','Ćwiczenie '+(i.index+1)+' · '+(i.completed?'ukończone':'nieukończone')+' · powtórzenia: '+(i.repetitions??'—')+' · trudność: '+(i.difficulty??'—'));
   }
   offset=page;prev.disabled=offset===0;next.disabled=!data.hasMore;status.textContent=data.items.length?'':'Brak sesji na tej stronie.';
  }catch{if(!token.signal.aborted){body.replaceChildren();status.textContent='Nie można pobrać historii rehabilitacji.';prev.disabled=offset===0;}}
 }
 panel.querySelector('[data-load]').onclick=()=>load(0);
 prev.onclick=()=>load(Math.max(0,offset-50));next.onclick=()=>load(offset+50);
 globalThis.PatientTherapyHistory={reset};
})();
