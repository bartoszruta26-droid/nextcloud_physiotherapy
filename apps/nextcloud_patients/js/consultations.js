(() => {
 'use strict';
 const inbox=document.getElementById('consult-inbox'),history=document.getElementById('consult-history');
 if(!inbox)return;
 const api=document.getElementById('patient-app').dataset.api;
 const content=inbox.querySelector('[data-content]');
 let current=null,serial=0,expiry;
 const date=t=>new Date(Number(t)*1000).toLocaleString('pl-PL');
 function add(parent,tag,text){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
 }
 function button(parent,text,action){
  const b=add(parent,'button',text);b.type='button';b.onclick=action;return b;
 }
 function clear(){
  serial++;clearTimeout(expiry);content.replaceChildren();
 }
 function reset(patient=null){
  current=patient;clear();
  for(const panel of [history,inbox])if(panel){panel.open=false;panel.querySelector('[data-list]').replaceChildren();}
 }
 async function request(path,method='GET',data){
  const response=await fetch(api+path,{method,headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},
   credentials:'same-origin',cache:'no-store',redirect:'error',body:data?JSON.stringify(data):undefined});
  if(!response.ok)throw Error('Nie potwierdzono operacji. Sprawdź dostęp i odśwież listę.');
  return response.json();
 }
 async function view(row){
  clear();const ticket=serial;
  try{
   const entry=await request('/consultations/'+row.id);
   if(ticket!==serial)return;
   const remaining=row.expiresAt*1000-Date.now();
   if(remaining<=0)throw Error();
   add(content,'h3',row.owner+' · '+entry.eventDate);
   add(content,'p',entry.body);
   for(const [key,value] of Object.entries(entry.details||{})){
    add(content,'p',key+' — '+(typeof value==='object'?JSON.stringify(value):value));
   }
   if(entry.canAnswer){
    const label=add(content,'label','Jednorazowa opinia do dokumentacji (maks. 4000 znaków) ');
    const input=add(label,'textarea','');input.maxLength=4000;input.autocomplete='off';
    const result=add(content,'output','');
    const send=button(content,'Podpisz i zapisz opinię',async()=>{
     const body=input.value.trim();
     if(!body){result.textContent='Wpisz treść opinii.';return;}
     if(!confirm('Zapisać opinię w kartotece jako trwały wpis z identyfikatorem Twojego konta? Zapis zakończy dostęp do tej wersji.'))return;
     send.disabled=true;input.readOnly=true;
     try{
      await request('/consultations/'+row.id+'/answer','POST',{body});
      if(ticket!==serial)return;
      clear();content.textContent='Opinia zapisana. Odśwież listę konsultacji.';
     }catch{
      result.textContent='Nie potwierdzono zapisu. Sprawdź z właścicielem kartoteki, czy opinia dotarła.';
      send.disabled=false;input.readOnly=false;
     }
    });
   }
   button(content,'Zamknij wpis',clear);
   expiry=setTimeout(clear,Math.min(remaining,300000));
  }catch{if(ticket===serial)content.textContent='Wpis niedostępny. Odśwież listę.';}
 }
 async function list(panel,offset=0,trigger=null){
  const sent=panel===history;
  if(sent&&!current)return;
  clear();const ticket=serial,box=panel.querySelector('[data-list]');
  const restoreFocus=trigger&&document.activeElement===trigger;
  box.textContent='Wczytywanie…';
  if(restoreFocus)panel.querySelector('button').focus();
  try{
   const data=await request((sent?'/'+current.id+'/consultations':'/consultations/incoming')+'?offset='+offset);
   if(ticket!==serial)return;
   box.textContent=data.items.length?'':'Brak konsultacji na tej stronie.';
   for(const row of data.items){
    const line=add(box,'p','');
    if(!sent){
     add(line,'span',row.owner+' · do '+date(row.expiresAt)+' ');
     button(line,'Otwórz wpis',()=>view(row));continue;
    }
    const state=Number(row.answered_at)?'odpowiedź '+date(row.answered_at):Number(row.revoked_at)?'cofnięto '+date(row.revoked_at):
     Number(row.archived)||Number(row.revision)!==Number(row.current_revision)?'wersja nieaktualna':
     Number(row.expires_at)*1000<=Date.now()?'wygasło':'do '+date(row.expires_at);
    add(line,'span',row.recipient+' · '+row.kind+' z '+row.event_date+' · nadano '+date(row.created_at)+' · '+state+
     ' · odczyty: '+row.total+(row.latest?' · ostatni '+date(row.latest):'')+' ');
    if(!Number(row.answered_at)&&!Number(row.revoked_at)&&Number(row.expires_at)*1000>Date.now())button(line,'Cofnij dostęp',async()=>{
     const patient=current;
     try{await request('/consultations/'+row.id,'DELETE');if(patient===current)await list(panel,offset);}
     catch{if(patient===current)line.textContent='Nie potwierdzono cofnięcia. Odśwież listę.';}
    });
   }
   if(offset)button(box,'Poprzednie',event=>list(panel,offset-25,event?.currentTarget));
   if(data.hasMore)button(box,'Następne',event=>list(panel,offset+25,event?.currentTarget));
  }catch{if(ticket===serial)box.textContent='Nie udało się pobrać konsultacji.';}
 }
 async function share(entry,label,allowReply=0){
  const patient=current;
  if(!patient||patient.archived||!history)return;
  const recipient=prompt('Dokładny login terapeuty w Nextcloud')?.trim();
  if(!recipient)return;
  const days=Number(prompt('Liczba dni dostępu (1–30)','1'));
  if(!Number.isInteger(days)||days<1||days>30)throw Error('Wybierz od 1 do 30 dni.');
  if(!confirm('Udostępnić użytkownikowi '+recipient+' wpis „'+label+'” z '+entry.eventDate+' na '+days+' dni? '+(allowReply?'Może dopisać jedną opinię. ':'Tylko odczyt. ')+'Odbiorca zobaczy pełną treść i szczegóły wpisu, w tym zawarte w nich dane osobowe. Zmiana wersji kartoteki zakończy dostęp.'))return;
  await request('/'+patient.id+'/consultations','POST',{entry:entry.id,recipient,days,allowReply,revision:patient.revision});
  if(current===patient){history.open=true;await list(history);}
 }
 for(const panel of [inbox,history])if(panel)panel.querySelector('button').onclick=()=>list(panel);
 inbox.addEventListener('toggle',()=>{if(!inbox.open)clear();});
 window.addEventListener('pagehide',()=>reset());
 globalThis.PatientConsultations={reset,share,canShare:kind=>!!history&&['recommendation','measurement','functional_scale','result','assessment','examination','visit'].includes(kind)};
})();
