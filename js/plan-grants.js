/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function init(){
 const root=document.getElementById('physio-app');if(!root)return;
 const get=id=>document.getElementById('physio-'+id),panel=get('grants'),form=get('grant-form'),list=get('grant-list'),status=get('grant-status'),received=get('grant-received'),body=get('grant-received-body'),rs=get('grant-received-status'),play=get('grant-play');
 const api=root.dataset.grantsApi;let selected=null,serial=0,readSerial=0,shared=null;
 const el=(p,t,v)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;p.append(n);return n;};
 async function req(path='',method='GET',data){const r=await fetch(api+path,{method,headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},credentials:'same-origin',cache:'no-store',body:data===undefined?undefined:JSON.stringify(data)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
 function url(id){const u=new URL(location.href);u.search='';u.hash='physio-grant='+id;return u.href;}
 async function refresh(){const p=selected,ticket=++serial;if(!p)return;list.replaceChildren();const rows=await req('/outgoing/'+encodeURIComponent(p.id));if(ticket!==serial||selected!==p)return;for(const grant of rows){const a=el(list,'article');el(a,'p',grant.recipient+' · rewizja '+grant.revision+' · ważność '+new Date(grant.expiresAt*1000).toLocaleString());const link=el(a,'input');link.readOnly=true;link.value=url(grant.id);link.setAttribute('aria-label','Link dla odbiorcy');const qr=el(a,'button','Pokaż QR');qr.type='button';qr.disabled=grant.expiresAt*1000<=Date.now();const qrBox=el(a,'div');qrBox.hidden=true;qr.setAttribute('aria-expanded','false');qr.addEventListener('click',()=>{if(!qrBox.hidden){qrBox.hidden=true;qrBox.replaceChildren();qr.setAttribute('aria-expanded','false');qr.textContent='Pokaż QR';return;}if(grant.expiresAt*1000<=Date.now()){qr.disabled=true;return;}try{const canvas=el(qrBox,'canvas');canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Kod QR linku do konspektu');PhysioGrantQR.draw(canvas,link.value);el(qrBox,'p','Odbiorca musi zalogować się na wskazane konto. Nie udostępniaj kodu osobom postronnym.');qrBox.hidden=false;qr.setAttribute('aria-expanded','true');qr.textContent='Ukryj QR';}catch(e){qrBox.replaceChildren();status.textContent='Nie można wygenerować kodu QR.';}});window.PhysioTherapyReport.attach(a,grant,api);const b=el(a,'button','Cofnij');b.type='button';b.addEventListener('click',async()=>{if(!confirm('Cofnąć dostęp?'))return;b.disabled=true;try{await req('/'+encodeURIComponent(grant.id),'DELETE');if(selected===p)await refresh();}catch(e){if(selected===p)status.textContent=e.message;}finally{b.disabled=false;}});}}
 async function createGuest(email){
  const endpoint=OC.getRootPath()+'/ocs/v2.php/apps/guests/api/v1/users?format=json';
  const response=await fetch(endpoint,{
   method:'PUT',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'no-store',
   headers:{Accept:'application/json','Content-Type':'application/json','OCS-APIRequest':'true',requesttoken:OC.requestToken},
   body:JSON.stringify({email,displayName:'',language:'pl',groups:[]})
  });
  if(!response.ok)throw Error();
  const result=await response.json();
  if(result?.ocs?.meta?.status!=='ok')throw Error();
 }
 if(panel && form){
 window.PhysioPlanGrants={async open(plan){selected=plan;panel.hidden=false;form.reset();status.textContent='Konspekt: '+plan.title;try{await refresh();}catch(e){if(selected===plan)status.textContent=e.message;}}};
 get('grant-close').addEventListener('click',()=>{selected=null;serial++;panel.hidden=true;form.reset();list.replaceChildren();status.textContent='';});
 let generation=0;
 const invite=form.elements?.inviteGuest;
 const recipientInput=form.elements?.recipient;
 function mode(){
  recipientInput.type=invite?.checked?'email':'text';
  form.elements.confirmed.checked=false;
 }
 invite?.addEventListener('change',mode);
 form.addEventListener('reset',()=>{generation++;if(recipientInput)recipientInput.type='text';});
 recipientInput?.addEventListener('input',()=>{form.elements.confirmed.checked=false;});
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  const p=selected,b=form.querySelector('button[type=submit]');
  if(!p||b.disabled||!form.elements.confirmed.checked)return;
  const ticket=generation;
  const current=()=>selected===p&&ticket===generation;
  const inviteGuest=!!invite?.checked;
  const recipient=recipientInput.value.trim();
  const days=Number(form.elements.days.value);
  if(!recipient)return;
  let created=false;
  const controls=Array.from(form.elements);
  controls.forEach(control=>{control.disabled=true;});
  try{
   if(inviteGuest){
    if(location.protocol!=='https:'){status.textContent='Zaproszenie wymaga HTTPS.';return;}
    status.textContent='Tworzenie konta Guests…';
    await createGuest(recipient);
    created=true;
    if(!current())return;
    invite.checked=false;
    mode();
   }
   status.textContent='Tworzenie przydziału…';
   const result=await req('','POST',{planId:p.id,revision:p.revision,recipient,days,inviteGuest});
   if(!current())return;
   form.reset();
   status.textContent=!inviteGuest?'Utworzono link dla wskazanego konta':
    result.welcomeShared?'Utworzono przydział i udostępniono plik powitalny. Sprawdź odbiór zaproszenia.':
    'Przydział zapisany. Sprawdź w Plikach udostępnienie pliku powitalnego i odbiór zaproszenia. Nie powtarzaj przydziału.';
   try{await refresh();}catch(error){if(selected===p)status.textContent+=' Odśwież listę przydziałów.';}
  }catch(error){
   if(current()){
    form.elements.confirmed.checked=false;
    status.textContent=inviteGuest&&!created?'Nie potwierdzono utworzenia konta. Sprawdź Guests i ograniczenia grup. Konspekt nie został wysłany.':
     (created?'Utworzono konto. ':'')+'Nie potwierdzono przydziału. Przed ponowieniem sprawdź listę przydziałów i Pliki.';
   }
  }finally{controls.forEach(control=>{control.disabled=false;});}
 });
 }
 async function receive(){const ticket=++readSerial;shared=null;play.disabled=true;body.replaceChildren();const m=/^#physio-grant=([a-f0-9]{32})$/.exec(location.hash);received.hidden=!m;if(!m)return;rs.textContent='Wczytywanie…';try{const result=await req('/'+m[1]);if(ticket!==readSerial)return;shared=result.plan;el(body,'h3',shared.title);el(body,'p',shared.description);for(const item of shared.items){el(body,'h4',item.title);for(const k of ['instructions','precautions','equipment','notes'])if(item[k])el(body,'p',item[k]);el(body,'p',item.sets+' serii / '+item.repetitions+' powt. / '+item.durationSeconds+' s / przerwa '+item.restSeconds+' s');}rs.textContent='Ważność do '+new Date(result.expiresAt*1000).toLocaleString();play.disabled=false;}catch(e){if(ticket===readSerial)rs.textContent='Konspekt niedostępny dla tego konta lub wygasł.';}}
 play.addEventListener('click',async()=>{const m=/^#physio-grant=([a-f0-9]{32})$/.exec(location.hash);if(!m)return;const ticket=readSerial;play.disabled=true;try{const r=await req('/'+m[1]);if(ticket===readSerial)window.PhysioPlayerUI.open(r.plan);}catch(e){if(ticket===readSerial){body.replaceChildren();shared=null;rs.textContent='Konspekt niedostępny';}}finally{if(ticket===readSerial)play.disabled=!shared;}});
 const inbox=get('inbox-list'),inboxStatus=get('inbox-status'),prev=get('inbox-prev'),next=get('inbox-next');let offset=0,inboxTicket=0,inboxBusy=false;
 const retry=el(inboxStatus.parentNode,'button','Ponów odczyt');retry.type='button';retry.hidden=true;
 retry.addEventListener('click',()=>loadInbox(offset));
 async function loadInbox(target=offset){
  const ticket=++inboxTicket;inboxBusy=true;retry.hidden=true;inbox.replaceChildren();prev.disabled=next.disabled=true;inboxStatus.textContent='Wczytywanie…';
  try{
   const result=await req('/incoming?offset='+target);if(ticket!==inboxTicket)return;
   if(!Array.isArray(result.items))throw Error('Nieprawidłowa odpowiedź');
   offset=target;
   for(const grant of result.items){
    const a=el(inbox,'article');el(a,'h3',grant.title);el(a,'p',grant.itemCount+' ćwiczeń · rewizja '+grant.revision+' · ważność '+new Date(grant.expiresAt*1000).toLocaleString());
    const b=el(a,'button','Otwórz');b.type='button';b.addEventListener('click',()=>{const hash='#physio-grant='+grant.id;if(location.hash===hash)receive();else location.hash=hash;});
   }
   inboxStatus.textContent='Strona '+(offset/50+1)+' · '+(result.items.length?'Konspekty: '+result.items.length:'Brak aktywnych konspektów');
   prev.disabled=offset===0;next.disabled=!result.hasMore;
  }catch(e){if(ticket===inboxTicket){inbox.replaceChildren();inboxStatus.textContent='Nie można pobrać konspektów. Ponów odczyt bieżącej strony.';retry.hidden=false;prev.disabled=next.disabled=true;}}finally{if(ticket===inboxTicket)inboxBusy=false;}
 }
 get('inbox-refresh').addEventListener('click',()=>loadInbox(0));
 prev.addEventListener('click',()=>{if(!inboxBusy&&!prev.disabled)loadInbox(Math.max(0,offset-50));});
 next.addEventListener('click',()=>{if(!inboxBusy&&!next.disabled)loadInbox(offset+50);});
 window.addEventListener('hashchange',receive);receive();loadInbox();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
