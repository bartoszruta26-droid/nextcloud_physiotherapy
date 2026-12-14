(() => {
 'use strict';
 const root=document.getElementById('patient-app');if(!root)return;
 const api=root.dataset.api,form=document.getElementById('patient-form'),list=document.getElementById('patient-list'),status=document.getElementById('patient-status'),search=document.getElementById('patient-search'),prev=document.getElementById('patient-prev'),next=document.getElementById('patient-next');
 const state=document.getElementById('patient-state');let rows=[],offset=0,loadTicket=0;
 let medicalTicket=0,medicalPatient=null,medicalOffset=0,medicalRows=[];
 const medicalFilter=document.getElementById('medical-filter');
 const medical=document.getElementById('medical-panel'),mf=document.getElementById('medical-form'),ml=document.getElementById('medical-list'),ms=document.getElementById('medical-status'),mt=document.getElementById('medical-title'),mp=document.getElementById('medical-prev'),mn=document.getElementById('medical-next');
 const detailFields={"history":{"chiefComplaint":["Główna dolegliwość",1000],"onset":["Początek i przebieg",1000],"medicalHistory":["Wywiad chorobowy",2000],"medications":["Przyjmowane leki",2000],"allergies":["Alergie",1000],"functionalLimitations":["Ograniczenia funkcjonalne",2000]},"examination":{"observation":["Obserwacja",2000],"palpation":["Palpacja",2000],"rangeOfMotion":["Zakres ruchu",2000],"strength":["Siła mięśniowa",2000],"functionalTests":["Testy funkcjonalne",2000]},"diagnosis":{"codeSystem":["System klasyfikacji (wpis ręczny)",80],"code":["Kod (wpis ręczny)",80],"clinicalReasoning":["Uzasadnienie kliniczne",2000]},"recommendation":{"activity":["Aktywność",2000],"homeExercises":["Ćwiczenia domowe",2000],"followUp":["Kontrola",1000],"precautions":["Środki ostrożności",2000]},"result":{"testName":["Nazwa badania",160],"resultSummary":["Wynik",2000],"unit":["Jednostka",80],"referenceRange":["Zakres odniesienia",160]},"measurement":{"metric":["Nazwa pomiaru",160],"value":["Wartość liczbowa",32],"unit":["Jednostka",40],"bodyRegion":["Obszar ciała",160],"side":["Strona ciała",20],"method":["Metoda pomiaru",1000]},"treatment":{"procedure":["Procedura",2000],"bodyRegion":["Obszar ciała",160],"response":["Reakcja pacjenta",2000]}};
 const detailBox=document.getElementById('medical-details');
 function renderDetailInputs(){detailBox.replaceChildren();const defs=detailFields[mf.elements.kind.value]??{};for(const [key,[label,max]] of Object.entries(defs)){const l=el(detailBox,'label',label);const input=el(l,key==='side'?'select':max>160?'textarea':'input');input.dataset.detail=key;input.maxLength=max;if(mf.elements.kind.value==='measurement'){if(['metric','value','unit','method'].includes(key))input.required=true;if(key==='value')input.inputMode='decimal';if(key==='side')for(const [v,t] of [['','Nie podano'],['left','Lewa'],['right','Prawa'],['bilateral','Obustronnie'],['midline','Linia pośrodkowa'],['not_applicable','Nie dotyczy']]){const o=el(input,'option',t);o.value=v;}}}}
 function readDetails(){return Object.fromEntries([...detailBox.querySelectorAll('[data-detail]')].filter(n=>n.value.trim()).map(n=>[n.dataset.detail,n.value]));}
 const fields=['givenName','familyName','birthDate','phone','email'];
 async function req(path='',method='GET',data){const r=await fetch(api+path,{method,headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},credentials:'same-origin',cache:'no-store',body:data===undefined?undefined:JSON.stringify(data)});if(!r.ok)throw new Error('Błąd HTTP '+r.status);return r.json();}
 function el(p,t,v=''){const e=document.createElement(t);e.textContent=v;p.append(e);return e;}
 function button(p,v,action){const b=el(p,'button',v);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await action();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});}
 function render(){list.replaceChildren();const term=search.value.trim().toLocaleLowerCase();for(const r of rows){if(state.value==='active'&&r.archived||state.value==='archived'&&!r.archived)continue;const name=r.givenName+' '+r.familyName;if(!name.toLocaleLowerCase().includes(term))continue;const a=el(list,'article');el(a,'h3',name);el(a,'p',r.archived?'Archiwalny':'Aktywny');button(a,'Dokumentacja',()=>openMedical(r));if(!r.archived){button(a,'Edytuj',()=>{for(const k of [...fields,'id','revision'])form.elements[k].value=r[k]??'';form.elements.givenName.focus();});button(a,'Archiwizuj',async()=>{if(confirm('Archiwizować rekord?')){await req('/'+encodeURIComponent(r.id)+'/archive','POST',{revision:r.revision});form.reset();if(medicalPatient?.id===r.id)closeMedical();await load();}});}}}
 async function load(){const ticket=++loadTicket;const received=await req('?offset='+offset);if(ticket!==loadTicket)return;rows=received;prev.disabled=offset===0;next.disabled=rows.length<100;render();status.textContent='Załadowano rekordy na stronie: '+rows.length;}
 search.addEventListener('input',render);state.addEventListener('change',render);prev.addEventListener('click',()=>{offset=Math.max(0,offset-100);load().catch(e=>status.textContent=e.message);});next.addEventListener('click',()=>{offset+=100;load().catch(e=>status.textContent=e.message);});
 form.addEventListener('submit',async e=>{e.preventDefault();const submit=form.querySelector('button[type=submit]');submit.disabled=true;try{const id=form.elements.id.value,patient=Object.fromEntries(fields.map(k=>[k,form.elements[k].value]));await req(id?'/'+encodeURIComponent(id):'',id?'PUT':'POST',id?{patient,revision:Number(form.elements.revision.value)}:{patient});form.reset();await load();status.textContent='Zapisano.';}catch(e){status.textContent=e.message;}finally{submit.disabled=false;}});
 function closeMedical(){medicalTicket++;medicalPatient=null;medicalOffset=0;medicalRows=[];medicalFilter.value='';medical.hidden=true;mf.reset();detailBox.replaceChildren();ml.replaceChildren();mt.textContent='';ms.textContent='';}
 function resetEntry(){mf.reset();mf.elements.corrects.value='';mf.elements.kind.value='visit';renderDetailInputs();const d=new Date();mf.elements.eventDate.value=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
 async function openMedical(r){closeMedical();medicalPatient={...r};medical.hidden=false;mt.textContent=r.givenName+' '+r.familyName;mf.hidden=r.archived;resetEntry();await loadMedical();}
 async function loadMedical(){
  if(!medicalPatient)return;
  const id=medicalPatient.id,ticket=++medicalTicket;medicalRows=[];ml.replaceChildren();ms.textContent='Wczytywanie…';
  mp.disabled=mn.disabled=true;
  const entries=await req('/'+encodeURIComponent(id)+'/medical?offset='+medicalOffset);
  if(ticket!==medicalTicket||medicalPatient?.id!==id)return;
  medicalRows=entries;renderMedical();
  mp.disabled=medicalOffset===0;mn.disabled=entries.length<50;
 }
 function renderMedical(){
  ml.replaceChildren();if(!medicalPatient)return;
  const labels={visit:'Wizyta',assessment:'Ocena',treatment:'Postępowanie',history:'Wywiad',examination:'Badanie przedmiotowe',diagnosis:'Rozpoznanie',recommendation:'Zalecenia',result:'Wynik badania',measurement:'Pomiar',correction:'Sprostowanie'};
  const visible=medicalRows.filter(entry=>!medicalFilter.value||entry.kind===medicalFilter.value);
  for(const entry of visible){
   const a=el(ml,'article');el(a,'h3',(labels[entry.kind]??'Wpis')+' · '+entry.eventDate);
   el(a,'p','Zapis: '+new Date(entry.createdAt*1000).toLocaleString()+' · nr '+entry.sequence);
   if(entry.createdBy)el(a,'p','Konto autora: '+entry.createdBy);
   el(a,'p',entry.body).className='medical-body';for(const [key,[label]] of Object.entries(detailFields[entry.kind]??{})){if(typeof entry.details?.[key]==='string'&&entry.details[key]){el(a,'strong',label);el(a,'p',entry.details[key]).className='medical-body';}}if(entry.corrects)el(a,'p','Sprostowanie wpisu: '+entry.corrects);el(a,'small','ID: '+entry.id);
   if(!medicalPatient.archived)button(a,'Sprostuj',()=>{resetEntry();mf.elements.kind.value='correction';renderDetailInputs();mf.elements.corrects.value=entry.id;mf.elements.body.focus();});
  }
  ms.textContent='Widoczne wpisy: '+visible.length+' / '+medicalRows.length+' na stronie';
 }
 medicalFilter.addEventListener('change',renderMedical);
 mf.elements.kind.addEventListener('change',()=>{if(mf.elements.kind.value!=='correction')mf.elements.corrects.value='';renderDetailInputs();});
 document.getElementById('medical-close').addEventListener('click',closeMedical);
 document.getElementById('medical-new').addEventListener('click',resetEntry);
 mp.addEventListener('click',()=>{medicalOffset=Math.max(0,medicalOffset-50);loadMedical().catch(e=>ms.textContent=e.message);});
 mn.addEventListener('click',()=>{medicalOffset+=50;loadMedical().catch(e=>ms.textContent=e.message);});
 mf.addEventListener('submit',async e=>{
  e.preventDefault();if(!medicalPatient||medicalPatient.archived)return;
  const current=medicalPatient,submit=mf.querySelector('button[type=submit]');submit.disabled=true;
  try{
   const kind=mf.elements.kind.value,entry={kind,eventDate:mf.elements.eventDate.value,body:mf.elements.body.value,corrects:kind==='correction'?mf.elements.corrects.value:null,details:readDetails()};
   const result=await req('/'+encodeURIComponent(current.id)+'/medical','POST',{revision:current.revision,entry});
   if(medicalPatient!==current)return;current.revision=result.revision;resetEntry();medicalOffset=0;await loadMedical();await load();if(medicalPatient===current)ms.textContent='Dodano nowy wpis.';
  }catch(e){if(medicalPatient===current)ms.textContent=e.message+' — przy konflikcie otwórz kartotekę ponownie.';}finally{submit.disabled=false;}
 });
 load().catch(e=>status.textContent=e.message);
})();