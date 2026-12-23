(() => {
 'use strict';
 const root=document.getElementById('patient-app');if(!root)return;
 const api=root.dataset.api,form=document.getElementById('patient-form'),list=document.getElementById('patient-list'),status=document.getElementById('patient-status'),search=document.getElementById('patient-search'),prev=document.getElementById('patient-prev'),next=document.getElementById('patient-next');
 const state=document.getElementById('patient-state');let rows=[],offset=0,loadTicket=0,pageLoaded=false;
 let medicalTicket=0,medicalPatient=null,medicalOffset=0,medicalRows=[];
 const medicalFilter=document.getElementById('medical-filter');
 const medical=document.getElementById('medical-panel'),mf=document.getElementById('medical-form'),ml=document.getElementById('medical-list'),ms=document.getElementById('medical-status'),mt=document.getElementById('medical-title'),mp=document.getElementById('medical-prev'),mn=document.getElementById('medical-next');
 if(['read','append'].includes(root.dataset.role))list.dataset.restricted='yes';
 if(root.dataset.role==='read'){ml.dataset.readOnly='yes';mf.dataset.role='read';}
 const detailFields={"history":{"chiefComplaint":["Główna dolegliwość",1000],"onset":["Początek i przebieg",1000],"medicalHistory":["Wywiad chorobowy",2000],"medications":["Przyjmowane leki",2000],"allergies":["Alergie",1000],"functionalLimitations":["Ograniczenia funkcjonalne",2000]},"examination":{"observation":["Obserwacja",2000],"palpation":["Palpacja",2000],"rangeOfMotion":["Zakres ruchu",2000],"strength":["Siła mięśniowa",2000],"functionalTests":["Testy funkcjonalne",2000]},"diagnosis":{"codeSystem":["System klasyfikacji (wpis ręczny)",80],"code":["Kod (wpis ręczny)",80],"clinicalReasoning":["Uzasadnienie kliniczne",2000]},"recommendation":{"activity":["Aktywność",2000],"homeExercises":["Ćwiczenia domowe",2000],"followUp":["Kontrola",1000],"precautions":["Środki ostrożności",2000]},"result":{"testName":["Nazwa badania",160],"resultSummary":["Wynik",2000],"unit":["Jednostka",80],"referenceRange":["Zakres odniesienia",160]},"functional_scale":{"instrument":["Nazwa skali",160],"instrumentVersion":["Wersja skali",80],"score":["Wynik",32],"minimum":["Minimum skali",32],"maximum":["Maksimum skali",32],"method":["Metoda oceny",1000],"context":["Kontekst badania",2000]},"measurement":{"metric":["Nazwa pomiaru",160],"value":["Wartość liczbowa",32],"unit":["Jednostka",40],"bodyRegion":["Obszar ciała",160],"side":["Strona ciała",20],"method":["Metoda pomiaru",1000]},"treatment":{"procedure":["Procedura",2000],"bodyRegion":["Obszar ciała",160],"response":["Reakcja pacjenta",2000]}};
 const detailBox=document.getElementById('medical-details');
 function renderDetailInputs(){globalThis.PatientCareLinks?.reset();detailBox.replaceChildren();if(mf.elements.kind.value==='neurology'){globalThis.PatientNeurology.mount(detailBox);return;}const defs=Object.hasOwn(detailFields,mf.elements.kind.value)?detailFields[mf.elements.kind.value]:{};for(const [key,[label,max]] of Object.entries(defs)){const l=el(detailBox,'label',label);const input=el(l,key==='side'?'select':max>160?'textarea':'input');input.dataset.detail=key;input.maxLength=max;if(mf.elements.kind.value==='functional_scale'){if(key!=='context')input.required=true;if(['score','minimum','maximum'].includes(key))input.inputMode='decimal';}if(mf.elements.kind.value==='measurement'){if(['metric','value','unit','method'].includes(key))input.required=true;if(key==='value')input.inputMode='decimal';if(key==='side')for(const [v,t] of [['','Nie podano'],['left','Lewa'],['right','Prawa'],['bilateral','Obustronnie'],['midline','Linia pośrodkowa'],['not_applicable','Nie dotyczy']]){const o=el(input,'option',t);o.value=v;}}}globalThis.PatientPainMap?.mount(detailBox,mf.elements.kind.value);}
 function readDetails(){
  if(mf.elements.kind.value==='neurology')return globalThis.PatientNeurology.collect(detailBox);
  const details={};
  for(const field of detailBox.querySelectorAll('[data-detail]')){
   const key=field.dataset.detail;
   const value=key==='functionalTests' && field.collectTests ? field.collectTests() : field.value;
   if(value===null || value.trim())details[key]=value;
  }
  return details;
 }
 const fields=['givenName','familyName','birthDate','phone','email','preferredName','preferredLanguage','preferredContact'];
 async function req(path='',method='GET',data){const r=await fetch(api+path,{method,headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},credentials:'same-origin',cache:'no-store',body:data===undefined?undefined:JSON.stringify(data)});if(r.status===409 && data?.observations && path.endsWith('/laboratory/import')){const conflict=await r.json();if(conflict.error==='duplicate_observations')return conflict;throw Error('Konflikt wersji kartoteki');}if(r.status===409 && data?.entry?.sourcePlans && (await r.json().catch(()=>null))?.error==='Plan unavailable or changed')throw new Error('Konspekt zmienił się lub jest niedostępny. Sprawdź zalecenia i odłącz nieaktualne powiązania.');if(!r.ok)throw new Error('Błąd HTTP '+r.status);return r.json();}
 function el(p,t,v=''){const e=document.createElement(t);e.textContent=v;p.append(e);return e;}
 function button(p,v,action){const b=el(p,'button',v);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await action();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});}
 function searchKey(value,fold=false){const key=value.trim().replace(/\s+/g,' ').toLocaleLowerCase('pl').normalize('NFC');return fold?key.normalize('NFD').replace(/\p{M}/gu,'').replace(/ł/g,'l'):key;}
 function render(){list.replaceChildren();const fold=search.dataset?.foldDiacritics==='true',term=searchKey(search.value,fold);let visible=0;for(const r of rows){if(state.value==='active'&&r.archived||state.value==='archived'&&!r.archived)continue;const name=[r.givenName,r.familyName].filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()).join(' ');
  const names=[name,[r.familyName,r.givenName]];
  if(typeof r.preferredName==='string'&&r.preferredName.trim()){
   names.push([r.preferredName,r.familyName],[r.familyName,r.preferredName]);
  }
  if(!names.some(parts=>searchKey(typeof parts==='string'?parts:parts.filter(v=>typeof v==='string').join(' '),fold).includes(term)))continue;visible++;const a=el(list,'article');el(a,'h3',name||'Kartoteka bez nazwy');el(a,'p',r.archived?'Archiwalny':'Aktywny');button(a,'Dokumentacja',()=>openMedical(r));if(list.dataset?.restricted==='yes')continue;if(!r.archived){button(a,'Edytuj',()=>{for(const k of [...fields,'id','revision'])form.elements[k].value=r[k]??'';form.elements.givenName.focus();});button(a,'Archiwizuj',async()=>{if(confirm('Archiwizować rekord?')){await req('/'+encodeURIComponent(r.id)+'/archive','POST',{revision:r.revision});if(form.elements.id.value===r.id&&String(form.elements.revision.value)===String(r.revision)&&fields.every(k=>form.elements[k].value===String(r[k]??'')))form.reset();if(medicalPatient?.id===r.id)closeMedical();try{await load();}catch(e){status.textContent='Zarchiwizowano kartotekę, ale nie odświeżono listy.';}}});}else{button(a,'Przywróć',async()=>{if(confirm('Przywrócić kartotekę do aktywnych?')){await req('/'+encodeURIComponent(r.id)+'/restore','POST',{revision:r.revision});if(medicalPatient?.id===r.id)closeMedical();try{await load();}catch(e){status.textContent='Przywrócono kartotekę, ale nie odświeżono listy.';}}});}}
  if(!visible&&pageLoaded)el(list,'p',rows.length?'Na tej stronie nie ma kartotek pasujących do filtrów.':'Na tej stronie nie ma kartotek.');
 }
 async function load(){return loadPage(offset);}
 let confirmedPage=false;
 async function loadPage(requestedOffset, activated){const ticket=++loadTicket;pageLoaded=false;let received;try{received=await req('?offset='+requestedOffset);if(!Array.isArray(received)||received.length>100||Array.from(received).some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Nieprawidłowa odpowiedź kartoteki');}catch(e){if(ticket!==loadTicket)return;pageLoaded=confirmedPage;if(pageLoaded)render();throw e;}if(ticket!==loadTicket)return;const keepFocus=activated&&typeof document!=='undefined'&&document.activeElement===activated;offset=requestedOffset;rows=received;pageLoaded=confirmedPage=true;prev.disabled=offset===0;next.disabled=rows.length<100;render();if(keepFocus&&activated.disabled){const other=activated===prev?next:prev;(other.disabled?search:other).focus();}status.textContent='Załadowano rekordy na stronie: '+rows.length;}
 const foldToggle=typeof document==='undefined'?null:document.getElementById('patient-search-fold');if(foldToggle){const update=()=>{search.dataset.foldDiacritics=String(foldToggle.checked);render();};foldToggle.addEventListener('change',update);search.dataset.foldDiacritics=String(foldToggle.checked);}
 search.addEventListener('input',render);state.addEventListener('change',render);prev.addEventListener('click',()=>{if(!prev.disabled)return loadPage(Math.max(0,offset-100),prev).catch(e=>status.textContent=e.message);});next.addEventListener('click',()=>{if(!next.disabled)return loadPage(offset+100,next).catch(e=>status.textContent=e.message);});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(form.hidden)return;
  const submit=form.querySelector('button[type=submit]');
  if(submit.disabled)return;
  submit.disabled=true;
  try{
   const id=form.elements.id.value,revision=form.elements.revision.value;
   const patient=Object.fromEntries(fields.map(k=>[k,form.elements[k].value]));
   await req(id?'/'+encodeURIComponent(id):'',id?'PUT':'POST',id?{patient,revision:Number(revision)}:{patient});
   const sameDraft=form.elements.id.value===id&&form.elements.revision.value===revision
    &&fields.every(k=>form.elements[k].value===patient[k]);
   if(sameDraft)form.reset();
   else if(id&&form.elements.id.value===id&&form.elements.revision.value===revision){
    // The successful conditional update advances this exact revision once.
    form.elements.revision.value=String(Number(revision)+1);
   }
   try{
    await load();
    status.textContent=sameDraft?'Zapisano.':'Zapisano wysłaną wersję. Bieżący szkic pozostał bez zmian.';
   }catch{
    status.textContent=sameDraft?'Zapisano rekord, ale nie udało się odświeżyć listy.':'Zapisano wysłaną wersję i zachowano bieżący szkic, ale nie udało się odświeżyć listy.';
   }
  }catch(e){status.textContent=e.message;}finally{submit.disabled=false;}
 });
 globalThis.PatientProgramSource=async function(parent,patientId,ref){
  const current=medicalPatient;
  if(!current||current.id!==patientId||!/^[a-f0-9]{32}$/.test(ref.id))return;
  parent.textContent='Pobieranie wpisu…';
  try{
   const entry=await req('/'+encodeURIComponent(patientId)+'/sources/'+ref.id);
   if(current!==medicalPatient||!parent.isConnected)return;
   if(entry.id!==ref.id||entry.kind!==ref.kind||entry.eventDate!==ref.date||!Array.isArray(entry.corrections))throw Error();
   parent.replaceChildren();
   if(entry.corrections.length){
    el(parent,'strong','Wpis sprostowano. Poniżej znajduje się również pierwotna treść.');
    for(const correction of entry.corrections){
     el(parent,'h5','Sprostowanie nr '+correction.sequence+' · '+correction.date);
     el(parent,'p',correction.body).className='medical-body';
    }
   }
   el(parent,'h5','Wpis źródłowy nr '+entry.sequence+' · '+entry.eventDate);
   showSession(parent,entry);
   el(parent,'p',entry.body).className='medical-body';
   if(entry.kind==='neurology')globalThis.PatientNeurology.render(parent,entry);
   const fields=Object.hasOwn(detailFields,entry.kind)?detailFields[entry.kind]:{};
   for(const [key,[label]] of Object.entries(fields)){
    const value=entry.details?.[key];
    if(typeof value==='string'&&value){el(parent,'strong',label);el(parent,'p',value).className='medical-body';}
   }
   if(!entry.corrections.length&&entry.kind==='neurology')return entry.details.observations.map(item=>item.structure).filter(Boolean)
  }catch{if(current===medicalPatient)parent.textContent='Nie można odczytać źródła. Zamknij i otwórz ponownie.';}
 };
 function showSession(parent,entry){
  const session=entry.therapySession;
  if(!session||!Array.isArray(session.items))return;
  const panel=el(parent,'details');
  el(panel,'summary','Relacja pacjenta · wersja programu '+session.revision);
  el(panel,'p','Zgłoszono '+new Date(session.reportedAt*1000).toLocaleString('pl-PL')+' (czas lokalny)');
  if(session.comment)el(panel,'p','Komentarz pacjenta · '+session.comment).className='medical-body';
  const table=el(panel,'table');
  el(table,'caption','Wykonanie ćwiczeń według pacjenta');
  const head=el(el(table,'thead'),'tr');
  for(const label of ['Pozycja','Ćwiczenie','Stan','Powtórzenia','Czas (s)','Trudność'])el(head,'th',label).scope='col';
  const rows=el(table,'tbody');
  const items=new Map(session.items.map(item=>[item.index,item]));
  for(let n=0;n<session.plannedCount;n++){
   const item=items.get(n),tr=el(rows,'tr');
   el(tr,'th',String(n+1)).scope='row';
   el(tr,'td',item?.exerciseId??'—');
   el(tr,'td',!item?'Brak zgłoszenia':item.completed?'Ukończone':'Nieukończone');
   for(const key of ['repetitions','durationSeconds','difficulty'])el(tr,'td',item?.[key]??'—');
  }
 }
 let recording=null;
 globalThis.PatientSessionRecord={
  allowed(id){
   return medicalPatient?.id===id&&!medicalPatient.archived&&mf.dataset.role!=='read';
  },
  async save(id,sessionId){
   const current=medicalPatient;
   if(!this.allowed(id)||recording||!/^[a-f0-9]{32}$/.test(sessionId))throw Error();
   recording=current;
   try{
    const revision=current.revision;
    const saved=await req('/'+encodeURIComponent(id)+'/medical/session','POST',{revision,sessionId});
    if(current!==medicalPatient||saved?.revision!==revision+1)throw Error();
    current.revision=Math.max(current.revision,saved.revision);
    clearHistory();clearAudit();
    try{
     await loadMedical(0);
     if(current===medicalPatient)await load();
    }catch{return 'Zapisano wynik. Odśwież kartotekę, aby zobaczyć wpis.';}
    return 'Zapisano wynik w dokumentacji.';
   }finally{recording=null;}
  }
 };
 function closeMedical(){globalThis.PatientLabImport?.reset();globalThis.PatientLabHistory?.reset();globalThis.PatientCalendar?.reset();globalThis.PatientChartFiles?.reset();globalThis.PatientMotionReview?.reset();clearBodyHistory();globalThis.PatientConsultations?.reset();globalThis.PatientTherapyHistory?.reset();globalThis.PatientPainMap?.reset();globalThis.PatientCareLinks?.reset();clearHistory();clearAudit();medicalTicket++;medicalPatient=null;medicalOffset=0;medicalRows=[];medicalFilter.value='';medical.hidden=true;mp.disabled=mn.disabled=true;mf.reset();detailBox.replaceChildren();ml.replaceChildren();mt.textContent='';ms.textContent='';}
 function appendMotionReport(body,report){
  const existing=body.value;
  if(!report.trim()||existing.includes(report))return 'Raport jest pusty lub już znajduje się w szkicu.';
  const combined=existing?existing+'\n\n'+report:report;
  if(combined.length>body.maxLength)return 'Raport przekracza limit pola. Zachowano dotychczasową treść.';
  body.value=combined;
  body.dispatchEvent(new Event('input',{bubbles:true}));
  body.focus();
  return 'Dodano do szkicu. Sprawdź datę i treść przed zapisaniem wpisu.';
 }
 function resetEntry(){globalThis.PatientChartFiles?.reset();mf.reset();mf.elements.corrects.value='';mf.elements.kind.value='visit';renderDetailInputs();const d=new Date();mf.elements.eventDate.value=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
 async function openMedical(r){closeMedical();medicalPatient={...r};
  globalThis.PatientLabHistory?.reset(offset=>req('/'+encodeURIComponent(r.id)+'/laboratory?offset='+offset));
  globalThis.PatientConsultations?.reset(medicalPatient);globalThis.PatientTherapyHistory?.reset(r.id);medical.hidden=false;mt.textContent=[r.givenName,r.familyName].filter(v=>typeof v==='string').join(' ');mf.hidden=mf.dataset?.role==='read'?true:r.archived;
  globalThis.PatientCalendar?.reset(!mf.hidden);
  if(!mf.hidden){
   const chart=medicalPatient;
   globalThis.PatientLabImport?.reset(async(observations,confirmed)=>{
    if(chart!==medicalPatient||medical.hidden||mf.hidden||chart.archived)throw Error();
    const revision=chart.revision;
    const saved=await req('/'+encodeURIComponent(chart.id)+'/laboratory/import','POST',{revision,observations});
    if(chart===medicalPatient&&saved?.error==='duplicate_observations')return saved;
    if(chart!==medicalPatient||!confirmed(saved,revision,observations.length))throw Error();
    chart.revision=Math.max(chart.revision,saved.revision);
   });
  }
  const owner=medicalPatient;
  if(globalThis.PatientMotionReview?.connect && !mf.hidden && ml.dataset?.readOnly!=='yes'){
   globalThis.PatientMotionReview?.connect?.(report=>{
    if(medicalPatient!==owner||medical.hidden||mf.hidden||owner.archived||
     ml.dataset?.readOnly==='yes'||mf.dataset?.role==='read'||mf.querySelector('button[type=submit]').disabled)
     return 'Kartoteka niedostępna do edycji.';
    if(!['visit','result'].includes(mf.elements.kind.value)||mf.elements.corrects.value)
     return 'Wybierz wizytę lub wynik badania w formularzu nowego wpisu.';
    return appendMotionReport(mf.elements.body,report);
   });
  }
  resetEntry();await loadMedical();}
 async function loadMedical(requestedOffset=medicalOffset){
  if(!medicalPatient)return;
  const id=medicalPatient.id,ticket=++medicalTicket;
  const previousDisabled=[medicalOffset===0,medicalRows.length<50];
  const active=globalThis.document?.activeElement;
  const focusOwner=(active===mp||active===mn)&&!active.disabled?active:null;
  function restorePagerFocus(){
   if(!focusOwner||(document.activeElement!==document.body&&document.activeElement!==focusOwner))return;
   const other=focusOwner===mp?mn:mp;
   const target=!focusOwner.disabled?focusOwner:!other.disabled?other:medicalFilter;
   if(document.activeElement!==target)target.focus({preventScroll:true});
  }
  ms.textContent='Wczytywanie…';
  mp.disabled=mn.disabled=true;
  let entries;
  try{
   entries=await req('/'+encodeURIComponent(id)+'/medical?offset='+requestedOffset);
   if(!Array.isArray(entries)||entries.length>50||Array.from(entries).some(entry=>!entry||typeof entry!=='object'||Array.isArray(entry)))throw Error('Nieprawidłowa odpowiedź dokumentacji');
  }catch(e){
   if(ticket!==medicalTicket||medicalPatient?.id!==id)return;
   [mp.disabled,mn.disabled]=previousDisabled;
   restorePagerFocus();
   throw e;
  }
  if(ticket!==medicalTicket||medicalPatient?.id!==id)return;
  medicalOffset=requestedOffset;medicalRows=entries;renderMedical();
  mp.disabled=medicalOffset===0;mn.disabled=entries.length<50;
  restorePagerFocus();
 }
 function renderMedical(){
  ml.replaceChildren();if(!medicalPatient)return;
  const labels={neurology:'Badanie neurologiczne',consultation:'Opinia konsultanta',visit:'Wizyta',assessment:'Ocena',treatment:'Postępowanie',history:'Wywiad',examination:'Badanie przedmiotowe',diagnosis:'Rozpoznanie',recommendation:'Zalecenia',result:'Wynik badania',measurement:'Pomiar',functional_scale:'Skala funkcjonalna',correction:'Sprostowanie'};
  const visible=medicalRows.filter(entry=>!medicalFilter.value||entry.kind===medicalFilter.value);
  for(const entry of visible){
   const a=el(ml,'article');el(a,'h3',(Object.hasOwn(labels,entry.kind)?labels[entry.kind]:'Wpis')+' · '+entry.eventDate);
   if(ml.dataset?.readOnly!=='yes'&&!medicalPatient.archived&&globalThis.PatientTherapyHistory?.attach&&
    ['visit','assessment','examination','result','measurement','functional_scale','neurology'].includes(entry.kind)){
    button(a,'Powiąż z nowym programem',()=>globalThis.PatientTherapyHistory.attach(entry,labels[entry.kind]));
   }
   if(globalThis.PatientConsultations?.canShare(entry.kind)&&!medicalPatient.archived){
    button(a,'Udostępnij tylko do odczytu',()=>globalThis.PatientConsultations.share(entry,labels[entry.kind]));
    button(a,'Poproś o opinię do kartoteki',()=>globalThis.PatientConsultations.share(entry,labels[entry.kind],1));
   }
   if(entry.kind==='measurement'&&entry.details){
    const d=entry.details
    if(d.surfacePoint)globalThis.PatientSurface?.history(a,d)
    if(d.painQuality)el(a,'p','Charakter bólu: '+d.painQuality)
    if(d.radiationRegion){
     const sides={left:'lewa',right:'prawa',midline:'linia pośrodkowa',bilateral:'obustronnie'}
     el(a,'p','Promieniowanie: '+d.bodyRegion+' ('+sides[d.side]+') → '+d.radiationRegion+' ('+sides[d.radiationSide]+')')
    }
   }
   if(entry.kind==='neurology'&&Array.isArray(entry.details?.observations))globalThis.PatientNeurology.render(a,entry);
   if(entry.kind==='examination' && entry.details?.markerType){
    const d=entry.details;
    el(a,'strong',[d.markerType,d.markerRegion,d.markerSide].join(' · '));
    globalThis.PatientBodyPreview?.marker(a,d);
    if(d.markerNote)el(a,'p',d.markerNote);
    const id=/^(FJ[0-9]{4}M?) · /.exec(d.markerRegion)?.[1];
    const link=document.querySelector('#care-links a[data-app="anatomy"]');
    if(id && link){
     const url=new URL(link.href);
     if(url.origin===location.origin){
      url.hash='structure-'+id;
      const open=el(a,'a','Pokaż strukturę w atlasie 3D');
      open.href=url.href;open.target='_blank';open.rel='noopener noreferrer';
     }
    }
   }
   el(a,'p','Zapis: '+new Date(entry.createdAt*1000).toLocaleString()+' · nr '+entry.sequence);
   if(entry.createdBy)el(a,'p','Konto autora: '+entry.createdBy);
   if(entry.kind==='consultation')el(a,'p','Wpis źródłowy '+entry.sourceEntry.slice(0,8));
   if(entry.therapySession)showSession(a,entry);
   el(a,'p',entry.body).className='medical-body';globalThis.PatientChartFiles?.show(a,entry.body);for(const [key,[label]] of Object.entries(Object.hasOwn(detailFields,entry.kind)?detailFields[entry.kind]:{})){if(typeof entry.details?.[key]==='string'&&entry.details[key]){el(a,'strong',label);el(a,'p',entry.details[key]).className='medical-body';}}if(entry.corrects)el(a,'p','Sprostowanie wpisu: '+entry.corrects);el(a,'small','ID: '+entry.id);
   if(entry.kind==='functional_scale'&&entry.details?.bergItems)el(a,'p','Berg · '+entry.details.bergItems.split(',').map((v,i)=>'Zadanie '+(i+1)+' – '+v).join(' · '));
   if(entry.kind==='functional_scale'&&entry.details?.barthelItems)el(a,'p','Barthel · '+entry.details.barthelItems.split(',').map((v,i)=>(globalThis.barthelLabels?.[i]||('Pozycja '+(i+1)))+' – '+v).join(' · '));
   if(entry.kind==='functional_scale'&&entry.details?.dashItems){
    const values=entry.details.dashItems.split(',');
    el(a,'p',entry.details.instrument+' · odpowiedzi '+values.filter(v=>v!=='X').length+'/'+values.length);
    el(a,'p',values.map((v,i)=>'Pozycja '+(i+1)+' – '+(v==='X'?'pominięta':v)).join(' · '));
   }
   if(entry.kind==='functional_scale'&&entry.details?.odiItems){
    const d=entry.details;
    const percent=(100*Number(d.score)/Number(d.maximum)).toLocaleString('pl-PL',{maximumFractionDigits:2});
    el(a,'p','ODI · '+d.score+'/'+d.maximum+' pkt · '+percent+'%');
    el(a,'p',d.odiItems.split(',').map((v,i)=>'Sekcja '+(i+1)+' – '+(v==='X'?'pominięta':v)).join(' · '));
   }
   if(entry.kind==='functional_scale'&&entry.details?.nihssItems)el(a,'p','NIHSS · '+(globalThis.formatNihss?.(entry.details.nihssItems)??entry.details.nihssItems));
   if(entry.kind==='functional_scale'&&entry.details?.tinettiItems)el(a,'p','Tinetti · '+(globalThis.formatTinetti?.(entry.details.tinettiItems)??entry.details.tinettiItems));
   if(entry.kind==='recommendation')globalThis.PatientCareLinks?.showSources?.(a,entry.sourcePlans);
   if(ml.dataset?.readOnly!=='yes'&&!medicalPatient.archived)button(a,'Sprostuj',()=>{resetEntry();mf.elements.kind.value='correction';renderDetailInputs();mf.elements.corrects.value=entry.id;mf.elements.body.focus();});
  }
  ms.textContent='Widoczne wpisy: '+visible.length+' / '+medicalRows.length+' na stronie';
 }
 medicalFilter.addEventListener('change',renderMedical);
 function orthopedicTests(box){
  const target=box.querySelector('[data-detail="functionalTests"]');
  if(!target)return;
  const panel=el(box,'fieldset');
  el(panel,'legend','Testy ortopedyczne');
  const list=el(panel,'datalist');list.id='patient-orthopedic-tests';
  for(const name of ['Lachmana','McMurraya','Apleya','Szuflady przedniej','Szuflady tylnej','Neera','Hawkinsa-Kennedy’ego','Jobe’a','Phalena','Tinela','FABER','FADIR','Thompsona','Lasègue’a']){
   el(list,'option').value=name;
  }
  const rows=el(panel,'div'),items=new Map();
  const add=el(panel,'button','Dodaj test');add.type='button';
  const notice=el(panel,'p');notice.setAttribute('role','status');
  function select(row,label,choices){
   const input=el(el(row,'label',label),'select');
   input.required=true;
   for(const choice of ['',...choices])el(input,'option',choice||'Wybierz').value=choice;
   return input;
  }
  function text(row,label,max){
   const input=el(el(row,'label',label),'input');
   input.maxLength=max;
   return input;
  }
  function collect(){
   const lines=[];
   for(const {name,region,side,result,note} of items.values()){
    const values=[name,region,side,result,note].map(input=>input.value.trim());
    if(values.slice(0,4).some(v=>!v))return null;
    lines.push('Test · '+values.filter(Boolean).join(' · '));
   }
   return [target.value,...lines].filter(Boolean).join('\n');
  }
  function refresh(){
   const value=collect();
   const error=value===null?'Uzupełnij nazwę, okolicę, stronę i wynik lub usuń niepełny test.':
    value.length>2000?'Opis i testy przekraczają łącznie 2000 znaków.':'';
   target.setCustomValidity(error);
   notice.textContent=error||('Liczba testów · '+items.size+' · wykorzystano '+value.length+' z 2000 znaków');
  }
  add.onclick=()=>{
   const row=el(rows,'fieldset');
   el(row,'legend','Test ortopedyczny');
   const name=text(row,'Nazwa testu lub własny wpis',120);
   name.required=true;name.setAttribute('list',list.id);
   const region=text(row,'Okolica ciała',120);region.required=true;
   const side=select(row,'Strona',['Lewa','Prawa','Obustronnie','Linia pośrodkowa','Nie dotyczy']);
   const result=select(row,'Wynik',['Dodatni','Ujemny','Niejednoznaczny','Nie wykonano']);
   const note=text(row,'Uwagi (opcjonalnie)',300);
   items.set(row,{name,region,side,result,note});
   const remove=el(row,'button','Usuń test');remove.type='button';
   remove.onclick=()=>{items.delete(row);row.remove();refresh();add.focus();};
   refresh();name.focus();
  };
  panel.addEventListener('input',refresh);
  panel.addEventListener('change',refresh);
  target.addEventListener('input',refresh);
  target.collectTests=collect;
  refresh();
 }
 mf.elements.kind.addEventListener('change',()=>{if(mf.elements.kind.value!=='correction')mf.elements.corrects.value='';renderDetailInputs();if(mf.elements.kind.value==='examination')orthopedicTests(detailBox);});
 document.getElementById('medical-close').addEventListener('click',closeMedical);
 document.getElementById('medical-new').addEventListener('click',resetEntry);
 mp.addEventListener('click',()=>{if(!mp.disabled)loadMedical(Math.max(0,medicalOffset-50)).catch(e=>ms.textContent=e.message);});
 mn.addEventListener('click',()=>{if(!mn.disabled)loadMedical(medicalOffset+50).catch(e=>ms.textContent=e.message);});
 mf.addEventListener('submit',async e=>{
  e.preventDefault();if(mf.dataset?.role==='read'||!medicalPatient||medicalPatient.archived)return;
  const current=medicalPatient,submit=mf.querySelector('button[type=submit]');if(submit.disabled)return;submit.disabled=true;
  try{
   const kind=mf.elements.kind.value,entry={kind,eventDate:mf.elements.eventDate.value,body:mf.elements.body.value,corrects:kind==='correction'?mf.elements.corrects.value:null,details:readDetails()};
   if(kind==='examination' && (entry.details.functionalTests===null || entry.details.functionalTests?.length>2000)){
    ms.textContent='Sprawdź kompletność i długość testów.';
    return;
   }
   if(kind==='recommendation' && entry.details.homeExercises){
    const refs=mf.querySelector('[data-detail="homeExercises"]')?.sourcePlans;
    if(refs?.length)entry.sourcePlans=refs;
   }
   const result=await req('/'+encodeURIComponent(current.id)+'/medical','POST',{revision:current.revision,entry});
   if(medicalPatient!==current)return;if(!Number.isSafeInteger(result?.revision)||result.revision<=current.revision){ms.textContent='Nie potwierdzono rewizji zapisu. Zachowano szkic; przed ponowieniem sprawdź dokumentację.';return;}current.revision=result.revision;clearBodyHistory();clearHistory();clearAudit();const sameDraft=(!entry.sourcePlans||JSON.stringify(mf.querySelector('[data-detail="homeExercises"]')?.sourcePlans)===JSON.stringify(entry.sourcePlans))&&mf.elements.kind.value===entry.kind&&mf.elements.eventDate.value===entry.eventDate&&mf.elements.body.value===entry.body&&(entry.kind!=='correction'||mf.elements.corrects.value===entry.corrects)&&JSON.stringify(readDetails())===JSON.stringify(entry.details);if(sameDraft)resetEntry();try{await loadMedical(0);await load();if(medicalPatient===current)ms.textContent=sameDraft?'Dodano nowy wpis.':'Dodano wpis. Zachowano bieżący szkic.';}catch{if(medicalPatient===current)ms.textContent='Dodano wpis, ale nie udało się odświeżyć dokumentacji.';}
  }catch(e){if(medicalPatient===current)ms.textContent=e.message+' — przy konflikcie otwórz kartotekę ponownie.';}finally{submit.disabled=false;}
 });
 const historySelect=document.getElementById('medical-history-group'),historyStatus=document.getElementById('medical-history-status'),historyBody=document.getElementById('medical-history-body');
 const bodyHistory=document.getElementById('patient-body-history');
 let bodyTicket=0;
 function clearBodyHistory(){
  bodyTicket++;
  if(!bodyHistory)return;
  bodyHistory.open=false;
  bodyHistory.querySelector('[data-map-output]').replaceChildren();
 }
 if(bodyHistory?.querySelector?.('[data-map-load]')){
  bodyHistory.querySelector('[data-map-load]').onclick=async()=>{
   if(!medicalPatient)return;
   const ticket=++bodyTicket,current=medicalPatient,revision=current.revision;
   const output=bodyHistory.querySelector('[data-map-output]');
   output.textContent='Wczytywanie map…';
   try{
    const data=await req('/'+encodeURIComponent(current.id)+'/measurements?bodyMap=1');
    if(ticket!==bodyTicket||medicalPatient!==current||current.revision!==revision)return;
    if(data.complete===false){output.textContent='Historia przekracza limit 1000 wpisów. Nie wyświetlono niepełnej mapy.';return;}
    if(!data.complete||!data.days||!globalThis.PatientBodyPreview?.compare)throw Error();
    globalThis.PatientBodyPreview.compare(output,data.days);
    const surfaceHistory=el(output,'div');
    try{globalThis.PatientSurface?.timeline(surfaceHistory,data.days);}
    catch{surfaceHistory.textContent='Porównanie 3D niedostępne.';}
   }catch{if(ticket===bodyTicket&&medicalPatient===current)output.textContent='Nie można pobrać historii map.';}
  };
 }
 const neuroPanel=document.getElementById('neuro-history');
 let neuroTicket=0;
 function clearNeuro(){
  neuroTicket++;
  if(!neuroPanel)return;
  neuroPanel.open=false;
  neuroPanel.querySelector('[data-neuro-results]').replaceChildren();
 }
 if(neuroPanel?.querySelector?.('button'))neuroPanel.querySelector('button').onclick=async()=>{
  if(!medicalPatient)return;
  const current=medicalPatient,ticket=++neuroTicket;
  const output=neuroPanel.querySelector('[data-neuro-results]');
  output.textContent='Wczytywanie…';
  try{
   const data=await req('/'+encodeURIComponent(current.id)+'/neurology');
   if(current===medicalPatient&&ticket===neuroTicket)globalThis.PatientNeurology.history(output,data);
  }catch{if(current===medicalPatient&&ticket===neuroTicket)output.textContent='Nie można pobrać historii badań neurologicznych.';}
 };
 let historyTicket=0,historyGroups=[];
 function clearHistory(){clearProgramHistory();clearNeuro();historyTicket++;historyGroups=[];historySelect.replaceChildren();historySelect.disabled=true;historyBody.replaceChildren();historyStatus.textContent='';}
 function compareMeasurements(parent,group){
  const points=group.points;
  if(points.length<2)return;
  const panel=el(parent,'fieldset');
  el(panel,'legend','Porównaj dwa pomiary');
  function picker(label,index){
   const select=el(el(panel,'label',label),'select');
   points.forEach((point,i)=>{
    const option=el(select,'option',point.date+' · nr '+point.sequence+' · '+point.value+' '+group.unit);
    option.value=String(i);
   });
   select.value=String(index);
   select.addEventListener('change',update);
   return select;
  }
  const start=picker('Wcześniejszy pomiar',points.length-2);
  const end=picker('Późniejszy pomiar',points.length-1);
  const output=el(panel,'output');
  output.setAttribute('aria-live','polite');
  function update(){
   const i=Number(start.value),j=Number(end.value);
   if(i>=j){
    output.textContent='Wybierz dwa różne wpisy w kolejności chronologicznej.';
    return;
   }
   const a=points[i],b=points[j];
   // Stored values have at most six fractional digits.
   const delta=(Math.round(Number(b.value)*1e6)-Math.round(Number(a.value)*1e6))/1e6;
   const days=(Date.parse(b.date+'T00:00:00Z')-Date.parse(a.date+'T00:00:00Z'))/86400000;
   const interval=days===0?'Ten sam dzień':days===1?'1 dzień':days+' dni';
   const change=(delta>0?'+':'')+delta.toLocaleString('pl-PL',{maximumFractionDigits:6});
   output.textContent=interval+' · '+a.value+' → '+b.value+' '+group.unit+' · różnica '+change+' '+group.unit;
  }
  update();
 }
 function renderHistory(){
  historyBody.replaceChildren();const group=historyGroups[Number(historySelect.value)];if(!group)return;
  const points=group.points;el(historyBody,'p','Metoda: '+group.method+'; jednostka: '+group.unit);if(group.kind==='functional_scale'){el(historyBody,'p','Wersja: '+group.version+' · deklarowany zakres: '+group.minimum+'–'+group.maximum);if(group.context)el(historyBody,'p','Kontekst: '+group.context);}
  compareMeasurements(historyBody,group);
  globalThis.PatientMeasurementSides?.(historyBody,group,historyGroups,el);
  if(group.summary){
   const s=group.summary,format=v=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('pl-PL',{maximumFractionDigits:6}):'—';
   const table=el(historyBody,'table'),header=el(el(table,'thead'),'tr');for(const t of ['Statystyka opisowa','Wartość'])el(header,'th',t);
   const rows=el(table,'tbody');
   for(const [name,value] of [['Liczba wpisów',s.count],['Pierwszy wynik',s.first],['Ostatni wynik',s.last],['Różnica ostatni − pierwszy',format(s.difference)],['Minimum',format(s.minimum)],['Maksimum',format(s.maximum)],['Średnia',format(s.mean)],['Mediana',format(s.median)],['Odchylenie standardowe próbki (N−1)',format(s.sampleSd)]]){
    const row=el(rows,'tr');el(row,'th',name);el(row,'td',String(value??'—'));
   }
   el(historyBody,'p','Statystyki opisują zapisane obserwacje. Znak różnicy nie oznacza poprawy ani pogorszenia; nie uwzględnia niepewności pomiaru.');
  }
  globalThis.PatientBodyPreview?.history(historyBody,group);
  globalThis.PatientNrsPreview?.(historyBody,group,historyGroups);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 640 200');svg.setAttribute('role','img');svg.setAttribute('aria-label','Wykres zapisanych wartości pomiaru; dane szczegółowe w tabeli');
  const times=points.map(p=>Date.parse(p.date+'T00:00:00Z')),values=points.map(p=>Number(p.value));
  if(times.every(Number.isFinite)&&values.every(Number.isFinite)&&points.length){
   const lo=group.kind==='functional_scale'?Number(group.minimum):Math.min(...values),hi=group.kind==='functional_scale'?Number(group.maximum):Math.max(...values),start=Math.min(...times),end=Math.max(...times);
   const coords=points.map((p,i)=>[start===end?320:40+560*(times[i]-start)/(end-start),hi===lo?95:170-150*(values[i]-lo)/(hi-lo)]);
   function shape(tag,attrs){const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);return n;}
   shape('path',{d:'M40 20 V170 H600',fill:'none',stroke:'currentColor'});
   shape('polyline',{points:coords.map(x=>x.join(',')).join(' '),fill:'none',stroke:'currentColor','stroke-width':1.5});
   for(const [x,y] of coords)shape('circle',{cx:x,cy:y,r:3,fill:'currentColor'});
   shape('text',{x:40,y:193,'font-size':11,fill:'currentColor'}).textContent=points[0].date;
   shape('text',{x:600,y:193,'text-anchor':'end','font-size':11,fill:'currentColor'}).textContent=points[points.length-1].date;
   shape('text',{x:35,y:20,'text-anchor':'end','font-size':10,fill:'currentColor'}).textContent=String(hi);
   shape('text',{x:35,y:170,'text-anchor':'end','font-size':10,fill:'currentColor'}).textContent=String(lo);
   historyBody.append(svg);
  }
  const table=el(historyBody,'table'),head=el(table,'thead'),header=el(head,'tr');
  for(const name of ['Data','Wartość','Nr wpisu'])el(header,'th',name);
  const rows=el(table,'tbody');
  for(const point of points){const tr=el(rows,'tr');el(tr,'td',point.date);el(tr,'td',point.value+' '+group.unit);el(tr,'td',point.sequence);}
 }
 function validHistory(result){
  if(result?.complete!==true||!Array.isArray(result.groups)||!Number.isSafeInteger(result.excluded)||result.excluded<0||result.groups.length+result.excluded>1000)return false;
  const sequences=new Set(),groups=new Set();
  const decimal=(v,scale)=>typeof v==='string'&&(scale?/^-?(?:0|[1-9]\d{0,5})(?:\.\d{1,6})?$/:/^-?(?:0|[1-9]\d{0,8})(?:\.\d{1,6})?$/).test(v);
  for(const g of result.groups){
   if(!g||!Array.isArray(g.points)||!g.points.length||g.points.length+sequences.size+result.excluded>1000)return false;
   const scale=g.kind==='functional_scale';
   const required=['metric','method','unit'];
   if(scale){
    required.push('version');
    if(g.unit!=='pkt'||!decimal(g.minimum,true)||!decimal(g.maximum,true)||+g.minimum>=+g.maximum||'side' in g||'bodyRegion' in g)return false;
   }else if(['kind','version','context','minimum','maximum'].some(k=>k in g))return false;
   const labels=required.concat(scale?['minimum','maximum','context']:['bodyRegion','side']);
   if(labels.some(k=>typeof g[k]!=='string')||required.some(k=>!g[k].trim()))return false;
   const key=JSON.stringify(labels.map(k=>g[k]));
   if(groups.has(key))return false;
   groups.add(key);
   let previous,mean=0,m2=0;
   const values=[];
   for(const p of g.points){
    if(typeof p?.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||p.date.startsWith('0000'))return false;
    const date=new Date(p.date);
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==p.date)return false;
    if(!Number.isSafeInteger(p.sequence)||p.sequence<0||sequences.has(p.sequence))return false;
    if(previous&&(previous.date>p.date||(previous.date===p.date&&previous.sequence>=p.sequence)))return false;
    sequences.add(p.sequence);
    previous=p;
    if(!decimal(p.value,scale))return false;
    const v=Number(p.value);
    if(scale&&(v<+g.minimum||v>+g.maximum))return false;
    // Match MeasurementHistory::describe in chronological order.
    values.push(v);
    const delta=v-mean;
    mean+=delta/values.length;
    m2+=delta*(v-mean);
   }
   const n=values.length,s=g.summary,mid=Math.floor(n/2);
   if(s?.count!==n||s.first!==g.points[0].value||s.last!==previous.value)return false;
   const difference=n>1?values[n-1]-values[0]:null;
   values.sort((a,b)=>a-b);
   const expected={difference,minimum:values[0],maximum:values[n-1],mean,
    median:n%2?values[mid]:(values[mid-1]+values[mid])/2,
    sampleSd:n>1?Math.sqrt(Math.max(0,m2/(n-1))):null};
   for(const [k,v] of Object.entries(expected)){
    if(v===null?s[k]!==null:!Number.isFinite(s[k])||Math.abs(s[k]-v)>8*Number.EPSILON*Math.abs(v))return false;
   }
  }
  return true;
 }
 document.getElementById('medical-history-load').addEventListener('click',async()=>{
  if(!medicalPatient)return;clearHistory();const current=medicalPatient,ticket=historyTicket;historyStatus.textContent='Wczytywanie…';
  try{
   const result=await req('/'+encodeURIComponent(current.id)+'/measurements');
   if(ticket!==historyTicket||medicalPatient!==current)return;
   if(result?.complete===false){historyStatus.textContent='Historia niekompletna — nie pokazujemy częściowych wyników.';return;}
   if(!validHistory(result))throw Error('Nieprawidłowa odpowiedź historii');
   historyGroups=result.groups;
   for(const [i,g] of historyGroups.entries()){const o=el(historySelect,'option',[g.metric,g.version,g.kind==='functional_scale'?g.minimum+'–'+g.maximum:'',g.bodyRegion,g.side,g.unit,g.method,g.context].filter(Boolean).join(' · '));o.value=String(i);}
   historySelect.disabled=!historyGroups.length;historyStatus.textContent='Porównywalne grupy: '+historyGroups.length+'; wyłączone wpisy: '+result.excluded+'. Bez interpretacji klinicznej.';
   renderHistory();
  }catch(e){if(ticket===historyTicket&&medicalPatient===current){clearHistory();historyStatus.textContent='Nie można pobrać historii.';}}
 });
 historySelect.addEventListener('change',renderHistory);
 const auditList=document.getElementById('medical-audit-list'),auditStatus=document.getElementById('medical-audit-status'),auditPrev=document.getElementById('medical-audit-prev'),auditNext=document.getElementById('medical-audit-next');
 let auditTicket=0,auditOffset=0;
 function clearAudit(){auditTicket++;auditOffset=0;auditList.replaceChildren();auditStatus.textContent='';auditPrev.disabled=auditNext.disabled=true;}
 async function loadAudit(){
  if(!medicalPatient)return;const current=medicalPatient,ticket=++auditTicket;
  auditList.replaceChildren();auditPrev.disabled=auditNext.disabled=true;auditStatus.textContent='Wczytywanie…';
  try{
   const result=await req('/'+encodeURIComponent(current.id)+'/audit?offset='+auditOffset);
   if(ticket!==auditTicket||medicalPatient!==current)return;
   if(!Array.isArray(result?.items)||result.items.length>50||typeof result.hasMore!=='boolean'||Array.from(result.items).some(row=>!row||typeof row.action!=='string'||!row.action||typeof row.actor!=='string'||!row.actor||!Number.isSafeInteger(row.occurredAt)||row.occurredAt<0||row.occurredAt>8640000000000))throw Error('Nieprawidłowa odpowiedź audytu');
   const labels={create:'Utworzenie',update:'Aktualizacja',archive:'Archiwizacja',restore:'Przywrócenie',medical_read:'Odczyt dokumentacji',consult_reply:'Odpowiedź konsultanta',medical_append:'Dodanie wpisu'};
   for(const row of result.items){const a=el(auditList,'p');el(a,'strong',Object.hasOwn(labels,row.action)?labels[row.action]:row.action);el(a,'span',' · '+row.actor+' · '+new Date(row.occurredAt*1000).toLocaleString());}
   auditStatus.textContent='Operacje na stronie: '+result.items.length;auditPrev.disabled=auditOffset===0;auditNext.disabled=!result.hasMore;
  }catch(e){if(ticket===auditTicket&&medicalPatient===current){auditStatus.textContent='Nie można odczytać audytu.';auditPrev.disabled=auditOffset===0;}}
 }
 document.getElementById('medical-audit-load').addEventListener('click',()=>{auditOffset=0;loadAudit();});
 auditPrev.addEventListener('click',()=>{auditOffset=Math.max(0,auditOffset-50);loadAudit();});
 auditNext.addEventListener('click',()=>{auditOffset+=50;loadAudit();});
 async function initialChart(){
  const target=/^#chart-program-([a-f0-9]{32})$/.exec(globalThis.location?.hash||'');
  const ticket=medicalTicket;
  await load();
  if(!target||ticket!==medicalTicket)return;
  const record=await req('/program/'+target[1]);
  if(ticket!==medicalTicket||globalThis.location.hash!==target[0])return;
  if(!/^[a-f0-9]{32}$/.test(record?.id)||!Number.isSafeInteger(record.revision))throw Error('Kartoteka niedostępna');
  await openMedical(record);
  if(medicalPatient?.id===record.id)medical.scrollIntoView({block:'start'});
 }
 const programPanel=document.getElementById('patient-programs');
 const programList=document.getElementById('patient-programs-list');
 let programRequest=0;
 function clearProgramHistory(){
  programRequest++;
  if(programPanel)programPanel.open=false;
  programList?.replaceChildren();
 }
 if(programPanel&&programList)document.getElementById('patient-programs-load').onclick=async()=>{
  const current=medicalPatient,ticket=++programRequest;
  if(!current)return;
  programList.textContent='Wczytywanie…';
  try{
   const data=await req('/'+encodeURIComponent(current.id)+'/programs');
   if(current!==medicalPatient||ticket!==programRequest)return;
   programList.replaceChildren();
   if(data.truncated)el(programList,'p','Pokazano historię z ostatnich 500 wpisów.');
   if(!data.programs.length)el(programList,'p','Brak powiązanych zaleceń w tym zakresie.');
   const labels={activity:'Aktywność',homeExercises:'Ćwiczenia',precautions:'Środki ostrożności',followUp:'Kontrola'};
   for(const rows of data.programs){
    const group=el(programList,'details');
    el(group,'summary',(rows[0].title||'Konspekt')+' · '+rows[0].ref.split(':')[0].slice(0,8));
    for(const row of rows){
     el(group,'h5',row.date+' · nr '+row.sequence+' · wersja '+row.ref.split(':')[1]);
     if(row.combined)el(group,'p','Zalecenie łączone');
     if(row.corrected)el(group,'strong','Sprostowano. Sprawdź sprostowanie w kartotece.');
     if(row.changed)el(group,'p','Zmiany względem wpisu nr '+row.comparedTo+' — '+(row.changed.map(k=>labels[k]).join(', ')||'bez zmian'));
     for(const [key,label] of Object.entries(labels)){
      if(row.details[key])el(group,'p',label+' · '+row.details[key]).className='medical-body';
     }
    }
   }
  }catch{
   if(ticket===programRequest&&current===medicalPatient)programList.textContent='Nie udało się pobrać historii zaleceń.';
  }
 };
 initialChart().catch(e=>status.textContent=e.message);
})();
