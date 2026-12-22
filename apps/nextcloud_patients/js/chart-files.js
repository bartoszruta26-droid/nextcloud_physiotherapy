(() => {
 'use strict';
 const pattern=/^\[NCFILE:([1-9]\d{0,18}):([a-f0-9]{64}):([a-f0-9]{64})\]$/;
 function references(body){
  const found=new Map();
  for(const line of body.split(/\r?\n/)){
   const match=pattern.exec(line.trim());
   if(match)found.set(match[0],{id:match[1],location:match[2],version:match[3]});
  }
  return [...found.values()];
 }
 function append(body,file,limit){
  const token='[NCFILE:'+file.id+':'+file.location+':'+file.version+']';
  if(!pattern.test(token))throw Error('Nieprawidłowa odpowiedź Files.');
  if(references(body).some(row=>row.id===file.id))throw Error('Plik jest już w tym wpisie.');
  const result=body+(body.endsWith('\n')||!body?'':'\n')+token+'\n';
  if(result.length>limit)throw Error('Za mało miejsca w treści wpisu.');
  return result;
 }
 function changes(ref,file){
  if(ref.id!==file.id)throw Error('Identyfikator nie pasuje.');
  const flags=[];
  if(ref.location!==file.location)flags.push('inna ścieżka na tym koncie');
  if(ref.version!==file.version)flags.push('zmieniony znacznik wersji');
  return flags.join(' · ')||'zgodna ścieżka i wersja';
 }
 function indexFiles(ids,data){
  if(data?.apiVersion!==1||!Array.isArray(data.items)||data.items.length!==ids.length)throw Error();
  const files=new Map();
  for(const item of data.items){
   if(!ids.includes(item.id)||files.has(item.id))throw Error();
   if(item.status==='available'){
    if(typeof item.name!=='string'||![item.location,item.version].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)))throw Error();
   }else if(item.status!=='unavailable')throw Error();
   files.set(item.id,item);
  }
  return files;
 }
 function registryPage(data,after){
  if(data?.apiVersion!==1||!Array.isArray(data.items)||data.items.length>25)throw Error();
  let last=BigInt(after||'0');
  for(const item of data.items){
   if(typeof item.id!=='string'||!/^[1-9]\d{0,18}$/.test(item.id)||BigInt(item.id)<=last)throw Error();
   last=BigInt(item.id);
   if(item.status==='available'&&
    (typeof item.locationChanged!=='boolean'||typeof item.versionChanged!=='boolean'))throw Error();
  }
  if(data.next!==null&&(typeof data.next!=='string'||!/^[1-9]\d{0,18}$/.test(data.next)||
   BigInt(data.next)<last||BigInt(data.next)<=BigInt(after||'0')))throw Error();
  indexFiles(data.items.map(item=>item.id),data);
  return data;
 }
 function eligibleReferences(refs,files){
  const allowed=new Set(),blocked=new Set();
  for(const ref of refs){
   const file=files.get(ref.id);
   if(file?.status==='available'&&file.id===ref.id&&file.version===ref.version&&file.location===ref.location){
    allowed.add(ref.id);
   }else blocked.add(ref.id);
  }
  return [...allowed].filter(id=>!blocked.has(id));
 }
 function receipt(ids,data){
  if(data?.apiVersion!==1||!Array.isArray(data.items)||data.items.length!==ids.length)throw Error();
  const expected=new Set(ids);
  const counts={added:0,unchanged:0,changed:0,unavailable:0};
  for(const item of data.items){
   if(!expected.delete(item.id)||!Object.prototype.hasOwnProperty.call(counts,item.status))throw Error();
   counts[item.status]++;
  }
  return counts;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={references,append,changes,indexFiles,registryPage,eligibleReferences,receipt};return;}
 const form=document.getElementById('medical-form');
 if(!form)return;
 const body=form.elements.body;
 const pending=new Set();
 async function lookup(params,endpoint='/apps/nextcloud_patients/api/v1/chart-files/resolve'){
  const controller=new AbortController();
  pending.add(controller);
  try{
   const url=OC.generateUrl(endpoint);
   const res=await fetch(url,{method:'POST',mode:'same-origin',redirect:'error',
    headers:{requesttoken:OC.requestToken,'Content-Type':'application/json'},
    body:JSON.stringify(params),signal:controller.signal});
   if(!res.ok)throw Error('Plik niedostępny lub brak uprawnień.');
   return await res.json();
  }finally{pending.delete(controller);}
 }
 function add(parent,tag,text){
  const item=document.createElement(tag);
  item.textContent=text;
  if(tag==='button')item.type='button';
  parent.append(item);
  return item;
 }
 const box=document.createElement('details');
 body.closest('label').after(box);
 add(box,'summary','Załącz plik z Nextcloud Files');
 add(box,'p','Wpis zachowa odnośnik do bieżącego pliku. Nie tworzy kopii ani udziału. Pozostaw kod NCFILE w osobnym wierszu.');
 const path=add(add(box,'label','Ścieżka w Plikach '),'input','');
 path.autocomplete='off';
 const verify=add(box,'button','Sprawdź plik');
 const choose=add(box,'button','Dodaj do treści');
 const status=add(box,'p','');
 status.setAttribute('role','status');
 let selected=null,revision=0;
 function invalidate(){
  revision++;
  selected=null;
  choose.disabled=true;
  status.textContent='';
 }
 const registryUrl='/apps/nextcloud_physiotherapy/api/v1/files/registry';
 const registry=add(box,'details','');
 add(registry,'summary','Wybierz z mojego rejestru Patients');
 add(registry,'p','Prywatna lista konta obejmuje różne kartoteki. Sprawdź, czy plik dotyczy bieżącego pacjenta.');
 const list=add(registry,'ul','');
 const more=add(registry,'button','Pokaż kolejne');
 const info=add(registry,'p','');
 info.setAttribute('role','status');
 let generation=0,cursor='';
 function clearRegistry(){
  generation++;
  cursor='';
  list.replaceChildren();
  more.hidden=true;
  info.textContent='';
 }
 function registryRow(file){
  const row=add(list,'li','Nr '+file.id+' · ');
  if(file.status!=='available'){
   row.append('Brak dostępu lub pliku.');
   return;
  }
  row.append(file.name+' ');
  if(file.locationChanged||file.versionChanged){
   row.append('Zmieniono ścieżkę lub wersję. Sprawdź plik w rejestrze Physiotherapy.');
   return;
  }
  const insert=add(row,'button','Załącz do szkicu');
  insert.onclick=async()=>{
   if(form.hidden||!registry.open||!box.open)return;
   const ticket=generation;
   insert.disabled=true;
   try{
    const live=await lookup({id:file.id});
    if(ticket!==generation||!row.isConnected||!registry.open||!box.open||
      form.hidden||form.querySelector('button[type=submit]').disabled)return;
    if(live.id!==file.id||live.version!==file.version||live.location!==file.location)throw Error();
    body.value=append(body.value,live,body.maxLength);
    body.dispatchEvent(new Event('input',{bubbles:true}));
    invalidate();
    info.textContent='Dodano odnośnik do szkicu. Sprawdź kartotekę przed zapisem.';
   }catch{
    if(ticket===generation)info.textContent='Nie dodano. Sprawdź wersję, dostęp, duplikaty i długość wpisu.';
   }finally{insert.disabled=false;}
  };
 }
 box.ontoggle=()=>{if(!box.open){registry.open=false;clearRegistry();}};
 async function loadPage(){
  const ticket=++generation;
  more.hidden=true;
  info.textContent='Pobieranie odnośników…';
  try{
   const data=await lookup({module:'patients',operation:'list',after:cursor},registryUrl);
   if(ticket!==generation||!registry.open)return;
   const page=registryPage(data,cursor);
   for(const file of page.items)registryRow(file);
   cursor=page.next;
   more.hidden=!cursor;
   info.textContent=list.children.length?'':'Brak odnośników w grupie Patients.';
  }catch{
   if(ticket!==generation)return;
   clearRegistry();
   info.textContent='Rejestr niedostępny. Możesz użyć ścieżki w Files.';
  }
 }
 registry.ontoggle=()=>{
  clearRegistry();
  if(registry.open)loadPage();
 };
 more.onclick=loadPage;
 function reset(){
  clearRegistry();
  registry.open=false;
  invalidate();
  for(const request of pending)request.abort();
  path.value='';
  box.open=false;
 }
 reset();
 window.addEventListener('pagehide',reset);
 path.oninput=invalidate;
 path.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();verify.click();}};
 verify.onclick=async()=>{
  invalidate();
  if(!path.value){status.textContent='Podaj ścieżkę pliku.';return;}
  const ticket=revision;
  status.textContent='Sprawdzanie…';
  try{
   const file=await lookup({path:path.value});
   if(ticket!==revision)return;
   selected=file;
   status.textContent=file.name+' · nr '+file.id;
   choose.disabled=false;
  }catch{if(ticket===revision)status.textContent='Nie można odczytać pliku. Sprawdź ścieżkę i dostęp.';}
 };
 choose.onclick=()=>{
  if(!selected||form.hidden||form.querySelector('button[type=submit]').disabled)return;
  try{
   body.value=append(body.value,selected,body.maxLength);
   body.dispatchEvent(new Event('input',{bubbles:true}));
   invalidate();
   path.value='';
   status.textContent='Dodano do szkicu. Zapisz wpis, aby zachować odnośnik.';
  }catch(error){status.textContent=error.message;}
 };
 async function batch(refs){
  const ids=[...new Set(refs.map(ref=>ref.id))];
  const files=new Map();
  const ticket=revision;
  for(let i=0;i<ids.length;i+=50){
   const part=ids.slice(i,i+50);
   const data=await lookup({ids:part},'/apps/nextcloud_physiotherapy/api/v1/files/resolve');
   if(ticket!==revision)throw Error();
   for(const [id,file] of indexFiles(part,data))files.set(id,file);
  }
  return files;
 }
 function offerRegistry(parent,refs){
  const panel=add(parent,'details','');
  add(panel,'summary','Dodaj odnośniki do mojego rejestru Patients');
  add(panel,'p','Rejestr jest prywatny dla konta i wspólny dla różnych kartotek. Nie tworzy kopii ani udziału.');
  const check=add(panel,'button','Sprawdź przed dodaniem');
  const message=add(panel,'p','');
  message.setAttribute('role','status');
  const save=add(panel,'button','Potwierdź dodanie');
  save.hidden=true;
  let ids=[],ticket=0;
  save.onclick=async()=>{
   if(!panel.open||!ids.length||check.disabled)return;
   const step=++ticket,epoch=revision;
   const valid=()=>step===ticket&&panel.isConnected&&panel.open&&epoch===revision;
   const selectedIds=ids;
   ids=[];
   save.hidden=true;
   check.disabled=true;
   let started=false;
   try{
    const live=eligibleReferences(refs,await batch(refs));
    if(!valid()||selectedIds.some(id=>!live.includes(id)))throw Error();
    const counts={added:0,unchanged:0,changed:0,unavailable:0};
    for(let i=0;i<selectedIds.length;i+=50){
     if(!valid())throw Error();
     const part=selectedIds.slice(i,i+50);
     started=true;
     const data=await lookup({module:'patients',operation:'include',ids:part},registryUrl);
     const result=receipt(part,data);
     for(const key of Object.keys(counts))counts[key]+=result[key];
    }
    if(!valid())throw Error();
    message.textContent='Dodano: '+counts.added+' · bez zmian: '+counts.unchanged+
     ' · zmiany w rejestrze: '+counts.changed+' · niedostępne: '+counts.unavailable;
    if(registry.open){clearRegistry();loadPage();}
   }catch{
    if(step===ticket)message.textContent=started?'Nie potwierdzono całości. Część plików mogła zostać dodana.':
     'Przerwano przed zapisem. Sprawdź załączniki ponownie.';
   }finally{if(step===ticket)check.disabled=false;}
  };
  panel.ontoggle=()=>{
   if(!panel.open){
    ticket++;
    ids=[];
    message.textContent='';
    save.hidden=true;
    check.disabled=false;
   }
  };
  check.onclick=async()=>{
   const step=++ticket;
   check.disabled=true;
   save.hidden=true;
   message.textContent='Sprawdzanie…';
   try{
    const files=await batch(refs);
    if(step!==ticket||!panel.isConnected)return;
    ids=eligibleReferences(refs,files);
    const skipped=new Set(refs.map(ref=>ref.id)).size-ids.length;
    message.textContent=(ids.length?'Do dodania · '+ids.join(', '):'Brak zgodnych plików.')+
     ' · pominięto niedostępne lub zmienione: '+skipped;
    save.hidden=!ids.length;
   }catch{
    if(step===ticket)message.textContent='Nie można sprawdzić plików. Sprawdź dostęp do Physiotherapy.';
   }finally{if(step===ticket)check.disabled=false;}
  };
 }
 function show(parent,text){
  const refs=references(text);
  if(refs.length)offerRegistry(parent,refs);
  const rows=[];
  const all=refs.length>1?add(parent,'button','Sprawdź wszystkie załączniki wpisu'):null;
  const summary=all?add(parent,'span',''):null;
  if(all){
   summary.setAttribute('role','status');
   all.onclick=async()=>{
    all.disabled=true;
    summary.textContent=' Sprawdzanie…';
    for(const row of rows){row.button.disabled=true;row.output.textContent='';}
    try{
     const files=await batch(refs);
     if(!all.isConnected)return;
     let available=0;
     for(const row of rows){
      const file=files.get(row.ref.id);
      if(file.status==='available'){row.display(file);available++;}
      else row.output.textContent=' Plik niedostępny lub brak uprawnień.';
     }
     summary.textContent=' Dostępne odnośniki: '+available+' z '+refs.length+'.';
    }catch{
     summary.textContent=' Nie udało się sprawdzić zestawu. Sprawdź pliki pojedynczo.';
    }finally{
     all.disabled=false;
     for(const row of rows)row.button.disabled=false;
    }
   };
  }
  for(const ref of refs){
   const row=add(parent,'div','');
   const button=add(row,'button','Sprawdź załącznik nr '+ref.id);
   const output=add(row,'span','');
   output.setAttribute('role','status');
   function display(file){
     output.textContent=' '+changes(ref,file)+' · ';
     const link=add(output,'a','Otwórz aktualny plik · '+file.name);
     link.href=OC.generateUrl('/f/'+ref.id);
     link.target='_blank';
     link.rel='noopener noreferrer';
   }
   rows.push({button,output,ref,display});
   button.onclick=async()=>{
    if(all){all.disabled=true;summary.textContent='';}
    output.textContent=' Sprawdzanie…';
    button.disabled=true;
    try{
     const file=await lookup({id:ref.id});
     if(!row.isConnected)return;
     display(file);
    }catch{output.textContent=' Plik niedostępny lub brak uprawnień.';}
    finally{button.disabled=false;if(all)all.disabled=rows.some(item=>item.button.disabled);}
   };
  }
 }
 globalThis.PatientChartFiles={reset,show};
})();
