/* Owner-only preparation of a patient handout; no publication or persistence. */
(function(root){
 'use strict';
 const textFields=['title','section','instructions','precautions','equipment'];
 const numericFields={sets:100,repetitions:1000,durationSeconds:86400,restSeconds:3600};
 function linkSummary(data){
  const valid=n=>Number.isInteger(n)&&n>=0&&n<=100;
  if(!data || ![data.protected,data.unprotected,data.extended,data.noExpiry].every(valid))throw Error();
  const total=data.protected+data.unprotected;
  if(total>100||data.extended>total||data.noExpiry>total)throw Error();
  if(!total)return 'Nie znaleziono aktywnych bezpośrednich linków publicznych utworzonych przez Ciebie.';
  return (data.unprotected?'Uwaga! Bez hasła: '+data.unprotected+'. ':'')+
   'Z hasłem: '+data.protected+'. Bez terminu ważności: '+data.noExpiry+
   '. Uprawnienia inne niż sam odczyt: '+data.extended+'.';
 }
 function formatReview(response,revision,formatter){
  if(!response||response.revision!==revision||response.requiresReview!==true||typeof formatter!=='function')throw Error('Nieprawidłowa wersja podglądu');
  const plan=response.plan;
  if(!plan||typeof plan.title!=='string'||!plan.title.trim()||!Array.isArray(plan.items)||plan.items.length<1||plan.items.length>100)throw Error('Nieprawidłowy konspekt');
  const items=Array.from(plan.items,item=>{
   if(!item||typeof item!=='object'||Array.isArray(item))throw Error('Nieprawidłowe ćwiczenie');
   const copy={};
   for(const key of textFields){
    if(typeof item[key]!=='string')throw Error('Nieprawidłowa treść');
    copy[key]=item[key];
   }
   for(const [key,max] of Object.entries(numericFields)){
    if(!Number.isSafeInteger(item[key])||item[key]<0||item[key]>max)throw Error('Nieprawidłowy parametr');
    copy[key]=item[key];
   }
   return copy;
  });
  return formatter({title:plan.title,items});
 }
 function nativeFileUrl(value,base){
  if(typeof value!=='string'||!value||typeof base!=='string')return null;
  try{
   const origin=new URL(base),url=new URL(value,origin);
   if(!['http:','https:'].includes(url.protocol)||url.origin!==origin.origin||url.username||url.password)return null;
   return url.href;
  }catch{return null;}
 }
 function createReview(fetchPreview,formatter,update){
  let ticket=0,text=null,fileRequest=null;
  const clear=()=>{ticket++;text=null;fileRequest=null;update({state:'closed',text:'',canSave:false});};
  return Object.freeze({
   close:clear,
   exportText(approved){if(!approved||text===null)throw Error('Najpierw sprawdź treść konspektu');return text;},
   exportFile(approved){if(!approved||fileRequest===null)throw Error('Najpierw sprawdź treść konspektu');return fileRequest;},
   async open(id,revision){
    const current=++ticket;text=null;fileRequest=null;update({state:'loading',text:'',canSave:false});
    try{
     if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||!Number.isSafeInteger(revision)||revision<1)throw Error('Nieprawidłowy konspekt');
     const response=await fetchPreview(id,revision);
     if(current!==ticket)return;
     text=formatReview(response,revision,formatter);
     if(response.text===text&&typeof response.reviewDigest==='string'&&/^[a-f0-9]{64}$/.test(response.reviewDigest))fileRequest=Object.freeze({planId:id,revision,reviewDigest:response.reviewDigest,reviewed:true});
     update({state:'ready',text,canSave:fileRequest!==null});
    }catch(e){if(current===ticket){text=null;fileRequest=null;update({state:'error',text:'',canSave:false});}}
   }
  });
 }
 function init(){
  const app=document.getElementById('physio-app');
  if(!app?.dataset.publicPreviewApi)return;
  const panel=document.getElementById('physio-public-review'),status=document.getElementById('physio-public-review-status');
  const body=document.getElementById('physio-public-review-body'),confirm=document.getElementById('physio-public-review-confirm');
  const save=document.getElementById('physio-public-review-save'),print=document.getElementById('physio-public-review-print'),close=document.getElementById('physio-public-review-close');
  if(!panel||!status||!body||!confirm||!save||!close||!root.PhysioPlanText)return;
  const file=document.getElementById('physio-public-review-file'),fileLink=document.getElementById('physio-public-review-file-link');
  const fileStatus=document.getElementById('physio-public-review-file-status')||status;
  let ready=false,opener=null,canSave=false,fileBusy=false,fileSaved=false,fileTicket=0;
  const checkPanel=document.getElementById('physio-link-check'),check=document.getElementById('physio-check-links'),resultBox=document.getElementById('physio-link-result');
  let savedCopy=null;
  const access=document.getElementById('patient-access');
  const password=document.getElementById('patient-password'),days=document.getElementById('patient-days');
  const issue=document.getElementById('patient-create'),remove=document.getElementById('patient-revoke');
  const output=document.getElementById('patient-url'),notice=document.getElementById('patient-status');
  let activeLink=null;
  async function sendLink(endpoint,data){
   const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',
    headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},body:JSON.stringify(data)});
   if(!response.ok)throw Error();
   return response.json();
  }
  if(access){
   issue.addEventListener('click',async()=>{
    if(issue.disabled||!ready||activeLink)return;
    if(!confirm.checked){notice.textContent='Najpierw potwierdź sprawdzenie treści.';return;}
    if(password.value.trim().length<12||password.value.trim()!==password.value){
     notice.textContent='Wpisz minimum 12 znaków bez spacji na początku i końcu.';return;
    }
    const ticket=fileTicket;
    issue.disabled=true;
    notice.textContent='Tworzenie linku…';
    try{
     const data={...review.exportFile(true),password:password.value,days:Number(days.value)};
     password.value='';
     const result=await sendLink(access.dataset.create,data);
     if(ticket!==fileTicket)return;
     const url=new URL(result.url);
     if(url.protocol!=='https:'||url.origin!==root.location.origin||!result.shareId||!result.fileId)throw Error();
     activeLink={name:result.name,fileId:result.fileId,shareId:result.shareId};
     output.value=url.href;
     output.hidden=remove.hidden=false;
     notice.textContent=result.name+' • Link wygasa '+new Date(result.expires).toLocaleString('pl-PL')+'. Skopiuj link i przekaż hasło osobno.';
     output.select();
    }catch(e){
     if(ticket===fileTicket)notice.textContent='Nie potwierdzono utworzenia linku. Sprawdź kopię i udostępnienia w Plikach przed ponownym otwarciem podglądu.';
    }
   });
   remove.addEventListener('click',async()=>{
    if(!activeLink||remove.disabled)return;
    const ticket=fileTicket;
    remove.disabled=true;
    try{
     const result=await sendLink(access.dataset.revoke,activeLink);
     if(ticket!==fileTicket)return;
     if(result.revoked!==true)throw Error();
     output.value='';
     output.hidden=remove.hidden=true;
     activeLink=null;
     issue.disabled=false;
     notice.textContent='Link unieważniono. Kopia pozostała w Plikach.';
    }catch(e){
     if(ticket===fileTicket)notice.textContent='Nie potwierdzono cofnięcia. Sprawdź udostępnienia w Plikach.';
    }finally{if(ticket===fileTicket)remove.disabled=false;}
   });
  }
  if(check && resultBox)check.addEventListener('click',async()=>{
   if(!savedCopy||check.disabled)return;
   const ticket=fileTicket;
   check.disabled=true;
   resultBox.textContent='Sprawdzanie…';
   try{
    const url=new URL(app.dataset.planLinkApi,root.location.href);
    if(url.origin!==root.location.origin)throw Error();
    const response=await fetch(url,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
     headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},body:JSON.stringify(savedCopy)});
    if(!response.ok)throw Error();
    const summary=linkSummary(await response.json());
    if(ticket===fileTicket)resultBox.textContent=summary;
   }catch{
    if(ticket===fileTicket)resultBox.textContent='Nie potwierdzono ustawień. Sprawdź udostępnianie w Plikach.';
   }finally{if(ticket===fileTicket)check.disabled=false;}
  });
  async function fetchPreview(planId,revision){
   const response=await fetch(app.dataset.publicPreviewApi,{
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},
    body:JSON.stringify({planId,revision})
   });
   if(!response.ok)throw Error('Podgląd niedostępny');
   return response.json();
  }
  const review=createReview(fetchPreview,root.PhysioPlanText.format,({state,text,canSave:available})=>{
   panel.hidden=state==='closed';body.textContent=text;confirm.checked=false;
   ready=state==='ready';confirm.disabled=!ready;save.disabled=true;if(print)print.disabled=true;
   savedCopy=null;
   if(access){
    activeLink=null;
    access.hidden=!ready||!available||!access.dataset.create||!access.dataset.revoke||root.location.protocol!=='https:';
    output.value=password.value=notice.textContent='';
    output.hidden=remove.hidden=true;
    issue.disabled=remove.disabled=false;
    days.value='3';
   }
   if(checkPanel)checkPanel.hidden=true;
   if(resultBox)resultBox.textContent='';
   if(check)check.disabled=false;
   fileTicket++;fileBusy=false;fileSaved=false;canSave=available&&!!app.dataset.publicFileApi;if(file)file.disabled=true;
   if(fileLink){fileLink.hidden=true;fileLink.removeAttribute?.('href');}
   if(fileStatus!==status)fileStatus.textContent='';
   status.textContent={closed:'',loading:'Pobieranie zapisanej wersji…',ready:'Sprawdź każdą instrukcję i usuń dane identyfikujące pacjenta przed eksportem.',error:'Nie udało się przygotować podglądu. Odśwież konspekt i spróbuj ponownie.'}[state];
  });
  confirm.addEventListener('change',()=>{save.disabled=!ready||!confirm.checked;if(print)print.disabled=save.disabled||!root.PhysioPublicPrint;if(file)file.disabled=save.disabled||!canSave||fileBusy||fileSaved;});
  if(file)file.addEventListener('click',async()=>{
   if(fileBusy||fileSaved||!canSave||!confirm.checked)return;
   const current=fileTicket;fileBusy=true;file.disabled=true;fileStatus.textContent='Zapisywanie kopii w Plikach Nextcloud…';
   try{
    const request=review.exportFile(confirm.checked);
    const response=await fetch(app.dataset.publicFileApi,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},body:JSON.stringify(request)});
    if(!response.ok)throw Error('Zapis niedostępny');
    const result=await response.json();
    if(current!==fileTicket)return;
    if(result.shared!==false||result.revision!==request.revision||typeof result.name!=='string')throw Error('Nieznany wynik zapisu');
    fileSaved=true;fileStatus.textContent='Zapisano plik w Plikach Nextcloud: '+result.name+'. Udostępnij go osobno w aplikacji Pliki.';
    if(checkPanel && app.dataset.planLinkApi && Number.isSafeInteger(result.fileId) && result.fileId>0){
     savedCopy={name:result.name,fileId:result.fileId};
     checkPanel.hidden=false;
    }
    const url=nativeFileUrl(result.fileUrl,root.location?.href);
    if(fileLink&&url){fileLink.href=url;fileLink.hidden=false;}
   }catch(e){if(current===fileTicket){fileSaved=true;fileStatus.textContent='Nie potwierdzono zapisu. Sprawdź Pliki Nextcloud przed ponowieniem.';}}
   finally{if(current===fileTicket){fileBusy=false;file.disabled=!canSave||!confirm.checked||fileSaved;}}
  });
  if(print)print.addEventListener('click',()=>{
   try{
    const text=review.exportText(confirm.checked);
    if(!root.PhysioPublicPrint)throw Error('Wydruk niedostępny');
    root.PhysioPublicPrint.open(text,(url,target)=>root.open(url,target));
    status.textContent='Otwarto osobną kopię do druku lub zapisania jako PDF.';
   }catch(e){status.textContent='Nie można otworzyć wydruku. Sprawdź blokadę wyskakujących okien lub pobierz TXT.';}
  });
  close.addEventListener('click',()=>{review.close();if(opener?.isConnected)opener.focus();opener=null;});
  save.addEventListener('click',()=>{
   try{
    const text=review.exportText(confirm.checked);
    const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='konspekt-cwiczen.txt';
    try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
    status.textContent='Przygotowano plik do pobrania. Link publiczny nie został utworzony.';
   }catch(e){status.textContent='Nie można przygotować pliku.';}
  });
  root.PhysioPublicReview=Object.freeze({open(plan){opener=document.activeElement;panel.hidden=false;status.focus();return review.open(plan.id,plan.revision);}});
 }
 const api=Object.freeze({formatReview,createReview,nativeFileUrl,linkSummary});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
 else init();
})(globalThis);
