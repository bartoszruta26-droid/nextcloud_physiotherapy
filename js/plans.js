/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-app');if(!root)return;
 const api=root.dataset.plansApi, exercises=root.dataset.api;
 const form=document.getElementById('physio-plan-form'), items=document.getElementById('physio-plan-items'), chooser=document.getElementById('physio-plan-exercise'), output=document.getElementById('physio-plan-list'), status=document.getElementById('physio-plan-status');
 let catalogue=[],draft=[],revision=0,loadTicket=0,catalogueTicket=0,editorGeneration=0;
 const searchLabel=document.createElement('label');searchLabel.textContent='Szukaj w konspektach ';
 const planSearch=document.createElement('input');planSearch.type='search';planSearch.maxLength=160;planSearch.setAttribute('aria-controls',output.id);searchLabel.append(planSearch);
 const planCount=document.createElement('p');planCount.setAttribute('role','status');
 output.before(searchLabel,planCount);
 function filterPlans(){const term=planSearch.value.normalize('NFKC').trim().toLocaleLowerCase('pl');let shown=0;for(const card of output.children){card.hidden=!(card.dataset.planSearch??'').includes(term);if(!card.hidden)shown++;}planCount.textContent='Konspekty: '+shown+' / '+output.children.length;}
 planSearch.addEventListener('input',filterPlans);
 const fields={sets:['Serie',100],repetitions:['Powtórzenia',1000],durationSeconds:['Czas (s)',86400],restSeconds:['Przerwa (s)',3600]};
 function el(p,t,v=''){const e=document.createElement(t);e.textContent=v;p.append(e);return e;}
 function button(p,v,action){const b=el(p,'button',v);b.type='button';b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await action();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});return b;}
 async function req(url,method='GET',data){const h={Accept:'application/json',requesttoken:OC.requestToken};if(data!==undefined)h['Content-Type']='application/json';const r=await fetch(url,{method,headers:h,credentials:'same-origin',body:data===undefined?undefined:JSON.stringify(data)});if(!r.ok){const error=new Error('HTTP '+r.status);error.status=r.status;throw error;}return r.json();}
 function editInput(p,label,value,cb,type='text',max=100){const l=el(p,'label',label+' '),i=el(l,'input');i.type=type;i.value=value;if(type==='number'){i.min=0;i.max=max;i.step=1;i.required=true;}else i.maxLength=max;i.addEventListener('input',()=>cb(type==='number'&&i.value!==''?Number(i.value):i.value));return i;}
 function moveDraft(index,direction){
  if(!Number.isInteger(index)||index<0||index>=draft.length||(direction!==-1&&direction!==1))return;
  const next=index+direction;
  if(next<0||next>=draft.length)return;
  [draft[next],draft[index]]=[draft[index],draft[next]];
  renderDraft(next,direction);
 }
 function copyDraft(index){
  if(!Number.isInteger(index)||index<0||index>=draft.length)return;
  if(draft.length>=100)throw Error('Limit 100 ćwiczeń');
  draft.splice(index+1,0,{...draft[index]});
  renderDraft(index+1);
 }
 function copySection(index){
  if(!Number.isInteger(index)||index<0||index>=draft.length)return;
  const section=draft[index].section;
  let first=index,last=index;
  while(first>0&&draft[first-1].section===section)first--;
  while(last+1<draft.length&&draft[last+1].section===section)last++;
  const copies=draft.slice(first,last+1).map(v=>({...v}));
  if(draft.length+copies.length>100)throw Error('Limit 100 ćwiczeń');
  draft.splice(last+1,0,...copies);
  renderDraft(last+1);
 }
 function moveSection(index,direction){
  if(!Number.isInteger(index)||index<0||index>=draft.length||(direction!==-1&&direction!==1))return;
  let first=index,last=index;
  while(first>0&&draft[first-1].section===draft[index].section)first--;
  while(last+1<draft.length&&draft[last+1].section===draft[index].section)last++;
  if(direction<0&&first===0||direction>0&&last===draft.length-1)return;
  let target=direction<0?first-1:last+1;
  const adjacent=draft[target].section;
  if(direction<0){while(target>0&&draft[target-1].section===adjacent)target--;}
  else{while(target+1<draft.length&&draft[target+1].section===adjacent)target++;}
  const group=draft.splice(first,last-first+1);
  const destination=direction<0?target:target-group.length+1;
  draft.splice(destination,0,...group);renderDraft(destination);
 }
 function renameSection(index,name){
  if(!Number.isInteger(index)||index<0||index>=draft.length||typeof name!=='string'||name.length>100)return;
  const previous=draft[index].section;
  if(previous===name)return;
  let first=index,last=index;
  while(first>0&&draft[first-1].section===previous)first--;
  while(last+1<draft.length&&draft[last+1].section===previous)last++;
  for(let i=first;i<=last;i++)draft[i].section=name;
  renderDraft(first);
 }
 function removeSection(index){
  if(!Number.isInteger(index)||index<0||index>=draft.length)return;
  const name=draft[index].section;
  let first=index,last=index;
  while(first>0&&draft[first-1].section===name)first--;
  while(last+1<draft.length&&draft[last+1].section===name)last++;
  if(!confirm('Usunąć sekcję i '+(last-first+1)+' ćwiczeń?'))return;
  draft.splice(first,last-first+1);
  renderDraft(Math.min(first,draft.length-1));
  if(!draft.length)form.elements.title.focus();
 }
 let sectionTemplate=null;
 const templates=window.PhysioSectionTemplates.create();
 const templateSelect=document.getElementById('physio-template-select'),templateName=document.getElementById('physio-template-name'),templateInfo=document.getElementById('physio-template-info');
 const templateSave=document.getElementById('physio-template-save'),templateLoad=document.getElementById('physio-template-load'),templateRename=document.getElementById('physio-template-rename'),templateDelete=document.getElementById('physio-template-delete'),templateClear=document.getElementById('physio-template-clear'),templatePaste=document.getElementById('physio-template-paste'),clipboardClear=document.getElementById('physio-template-clipboard-clear'),clipboardPreview=document.getElementById('physio-template-preview');
 function refreshTemplateControls(selection=templateSelect.value){
  const names=templates.list();templateSelect.replaceChildren();
  const placeholder=el(templateSelect,'option','Wybierz szablon');placeholder.value='';
  for(const entry of names){const option=el(templateSelect,'option',entry.name+' ('+entry.count+')');option.value=entry.name;}
  templateSelect.value=names.some(x=>x.name===selection)?selection:'';
  const selected=!!templateSelect.value,validName=window.PhysioSectionTemplates.isValidName(templateName.value);
  const info=window.PhysioSectionTemplates.inspect(sectionTemplate,catalogue,draft.length);
  templateSelect.disabled=!names.length;templateSave.disabled=!validName||!info.count||names.length>=window.PhysioSectionTemplates.MAX_TEMPLATES;
  templateLoad.disabled=!selected;templateRename.disabled=!selected||!validName;templateDelete.disabled=!selected;templateClear.disabled=!names.length;
  templatePaste.disabled=!info.canPaste;clipboardClear.disabled=!info.count;clipboardPreview.disabled=!info.count;
  templateInfo.textContent='Szablony sesji: '+names.length+' / 20. Schowek: '+info.count+' ćwiczeń; niedostępne: '+info.missing+'.'+(info.count&&draft.length+info.count>100?' Przekroczono limit 100 pozycji.':'')+(templateName.value.trim()&&!validName?' Skróć nazwę szablonu do 100 znaków.':'');
 }
 function templateAction(fn){return ()=>{try{fn();}catch(e){status.textContent=e.message;}finally{refreshTemplateControls();}};}
 function captureSection(index){
  if(!Number.isInteger(index)||index<0||index>=draft.length)return;
  const name=draft[index].section;
  let first=index,last=index;
  while(first>0&&draft[first-1].section===name)first--;
  while(last+1<draft.length&&draft[last+1].section===name)last++;
  sectionTemplate=window.PhysioSectionTemplates.copyItems(draft.slice(first,last+1));
  refreshTemplateControls();
  status.textContent='Skopiowano sekcję do schowka bieżącej sesji.';
 }
 function saveNamedTemplate(){
  const name=templates.save(templateName.value,sectionTemplate);templateName.value='';refreshTemplateControls(name);status.textContent='Zapisano szablon sesji: '+name;
 }
 function restoreNamedTemplate(){
  if(!templateSelect.value)return;
  sectionTemplate=templates.load(templateSelect.value);previewSectionClipboard();
 }
 function renameNamedTemplate(){
  if(!templateSelect.value)return;
  const name=templates.rename(templateSelect.value,templateName.value);templateName.value='';refreshTemplateControls(name);status.textContent='Zmieniono nazwę szablonu: '+name;
 }
 function deleteNamedTemplate(){
  if(templateSelect.value&&confirm('Usunąć wybrany szablon sesji?')){templates.remove(templateSelect.value);status.textContent='Usunięto szablon sesji.';}
 }
 function previewSectionClipboard(){
  if(!sectionTemplate?.length){status.textContent='Schowek sekcji jest pusty.';return;}
  const missing=sectionTemplate.filter(item=>!catalogue.some(x=>x.id===item.exerciseId)).length;
  status.textContent='Schowek: '+sectionTemplate.length+' ćwiczeń; niedostępne: '+missing+'. '+sectionTemplate.map(item=>item.title).join(', ');
 }
 function clearSectionClipboard(){
  sectionTemplate=null;
  status.textContent='Wyczyszczono schowek sekcji.';
 }
 function pasteSection(){
  if(!sectionTemplate?.length)return;
  if(draft.length+sectionTemplate.length>100)throw Error('Limit 100 ćwiczeń');
  if(sectionTemplate.some(item=>!catalogue.some(x=>x.id===item.exerciseId)))throw Error('Nie wszystkie ćwiczenia sekcji są dostępne w katalogu.');
  const first=draft.length;
  draft.push(...sectionTemplate.map(item=>({...item})));
  renderDraft(first);
 }
 function renderDraft(focusIndex=-1,direction=0){
  items.replaceChildren();
  const sectionCopyButtons=new Map();
  function updateSectionCopyLimits(){
   let first=0;
   while(first<draft.length){
    let end=first+1;
    while(end<draft.length&&draft[end].section===draft[first].section)end++;
    const disabled=draft.length+end-first>100;
    for(let i=first;i<end;i++){
     const control=sectionCopyButtons.get(i);
     if(control)control.disabled=disabled;
    }
    first=end;
   }
  }
  draft.forEach((v,i)=>{
   const a=el(items,'article');a.className='physio-item';el(a,'h3',v.title);
   globalThis.PhysioAtlas?.links(a,catalogue.find(x=>x.id===v.exerciseId));
   const section=editInput(a,'Sekcja',v.section,x=>{v.section=x;updateSectionCopyLimits();});
   editInput(a,'Uwagi',v.notes,x=>v.notes=x,'text',2000);
   for(const [k,[label,max]] of Object.entries(fields))editInput(a,label,v[k],x=>v[k]=x,'number',max);
   const up=button(a,'↑',()=>moveDraft(i,-1)),down=button(a,'↓',()=>moveDraft(i,1));
   up.setAttribute('aria-label','Przenieś wyżej: '+v.title);
   down.setAttribute('aria-label','Przenieś niżej: '+v.title);
   up.disabled=i===0;down.disabled=i===draft.length-1;
   const copy=button(a,'Kopiuj ćwiczenie',()=>copyDraft(i));
   copy.setAttribute('aria-label','Kopiuj ćwiczenie: '+v.title);
   copy.disabled=draft.length>=100;
   if(i===0||draft[i-1].section!==v.section){
    const groupCopy=button(a,'Kopiuj sekcję',()=>copySection(i));
    groupCopy.setAttribute('aria-label','Kopiuj sekcję: '+v.section);
    sectionCopyButtons.set(i,groupCopy);
    button(a,'Skopiuj sekcję do schowka',()=>captureSection(i));
    button(a,'Usuń sekcję',()=>removeSection(i));
    button(a,'Zmień nazwę sekcji',()=>{const name=window.prompt('Nowa nazwa sekcji',v.section);if(name!==null)renameSection(i,name);});
    const groupUp=button(a,'Sekcja ↑',()=>moveSection(i,-1));groupUp.disabled=i===0;
    button(a,'Sekcja ↓',()=>moveSection(i,1)).disabled=!draft.slice(i+1).some(x=>x.section!==v.section);
   }
   button(a,'Usuń z konspektu',()=>{
    draft.splice(i,1);
    renderDraft(Math.min(i,draft.length-1));
    if(!draft.length)form.elements.title.focus();
   });
   if(i===focusIndex){
    if(direction===0){section.focus();return;}
    const preferred=direction<0?up:down;
    (preferred.disabled?(direction<0?down:up):preferred).focus();
   }
  });
  updateSectionCopyLimits();
  refreshTemplateControls();
 }
 async function refreshCatalogue(){
  const ticket=++catalogueTicket;
  let received;
  try{received=await req(exercises);}catch(e){if(ticket!==catalogueTicket)return;throw e;}
  if(ticket!==catalogueTicket)return;
  if(!Array.isArray(received)||Array.from(received).some(x=>!x||typeof x!=='object'||Array.isArray(x)||typeof x.id!=='string'||typeof x.title!=='string'||typeof x.editable!=='boolean'))throw Error('Nieprawidłowa odpowiedź katalogu ćwiczeń');
  const local=received.filter(x=>x.editable);
  let extra=[];
  if(globalThis.document?.getElementById('physio-links')?.dataset?.api){
   try{
    const rows=await req(api+'/atlas');
    if(ticket!==catalogueTicket)return;
    const ids=new Set(local.map(x=>x.id));
    if(!Array.isArray(rows))throw Error();
    for(const row of rows){
     if(row?.editable!==true||typeof row.title!=='string'||typeof row.id!=='string'||!/^[a-f0-9]{32}$/.test(row.id)||ids.has(row.id))continue;
     ids.add(row.id);
     extra.push({...row,fromAtlas:true});
    }
   }catch{
    if(ticket!==catalogueTicket)return;
    extra=[];
    status.textContent='Atlas niedostępny. Możesz nadal korzystać z lokalnych ćwiczeń.';
   }
  }
  catalogue=local.concat(extra);
  if(globalThis.location?.hash?.startsWith('#atlas-plan-'))offerAtlasExercise();
  updateChoices();
  refreshTemplateControls();
 }

 let muscleFilter;
 function updateChoices(){
  const selected=chooser.value;
  const matches=muscleFilter ? muscleFilter(catalogue) : catalogue;
  chooser.replaceChildren();
  for(const x of matches){const o=el(chooser,'option',x.fromAtlas?'[Atlas] '+x.title:x.title);o.value=x.id;}
  if(matches.some(x=>x.id===selected))chooser.value=selected;
  chooser.disabled=!matches.length;
 }
 muscleFilter=globalThis.PhysioAtlas?.planPicker?.(updateChoices);
 function draftSignature(){return JSON.stringify([form.elements.id.value,form.elements.title.value,form.elements.description.value,draft]);}
 let baseline=draftSignature();
 function mayDiscard(){if(form.querySelector('button[type=submit]')?.disabled){status.textContent='Poczekaj na zakończenie zapisywania konspektu.';return false;}return draftSignature()===baseline||confirm('Porzucić niezapisane zmiany konspektu?');}
 function warnBeforeUnload(e){if(draftSignature()===baseline)return;e.preventDefault();e.returnValue='';}
 window.addEventListener('beforeunload',warnBeforeUnload);
 function reset(){editorGeneration++;form.reset();updateChoices();form.elements.id.value='';draft=[];revision=0;renderDraft();baseline=draftSignature();}
 templateName.addEventListener('input',()=>refreshTemplateControls());
 templateName.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault();});
 templateSelect.addEventListener('change',()=>refreshTemplateControls());
 templateSave.addEventListener('click',templateAction(saveNamedTemplate));
 templateLoad.addEventListener('click',templateAction(restoreNamedTemplate));
 templateRename.addEventListener('click',templateAction(renameNamedTemplate));
 templateDelete.addEventListener('click',templateAction(deleteNamedTemplate));
 templateClear.addEventListener('click',templateAction(()=>{if(confirm('Usunąć wszystkie szablony sesji i schowek?')){templates.clear();clearSectionClipboard();}}));
 templatePaste.addEventListener('click',templateAction(pasteSection));
 clipboardClear.addEventListener('click',templateAction(clearSectionClipboard));
 clipboardPreview.addEventListener('click',templateAction(previewSectionClipboard));
 refreshTemplateControls();
 if(globalThis.PhysioAtlas) globalThis.PhysioAtlas.saved=()=>refreshCatalogue().catch(()=>{status.textContent='Odśwież katalog przed dodaniem ćwiczenia.';});
 button(document.getElementById('physio-plan-actions'),'Odśwież katalog',refreshCatalogue);
 function appendExercise(x){
  if(form.querySelector('button[type=submit]')?.disabled)throw Error('Poczekaj na zakończenie zapisywania.');
  if(!x)throw Error('Wybierz ćwiczenie lub zmień filtr mięśnia.');
  if(draft.length>=100)throw new Error('Limit 100 ćwiczeń');
  draft.push({exerciseId:x.id,title:x.title,section:'Część główna',notes:'',...Object.fromEntries(Object.keys(fields).map(k=>[k,x[k]??0]))});
  renderDraft();
 }
 const actions=document.getElementById('physio-plan-actions');
 button(actions,'Dodaj ćwiczenie',()=>appendExercise(catalogue.find(x=>x.id===chooser.value)));
 let atlasAction;
 function offerAtlasExercise(){
  if(atlasAction)atlasAction.remove();
  const match=/^#atlas-plan-([a-f0-9]{32})$/.exec(globalThis.location?.hash||'');
  if(!match)return;
  const find=()=>catalogue.find(x=>x.fromAtlas===true&&x.id===match[1]);
  const exercise=find();
  if(!exercise){status.textContent='Wskazane ćwiczenie z atlasu jest niedostępne.';return;}
  atlasAction=button(actions,'Dodaj z atlasu: '+exercise.title,()=>{
   appendExercise(find());
   atlasAction.hidden=true;
   status.textContent='Dodano ćwiczenie do szkicu. Zapisz konspekt, aby zachować zmiany.';
   history.replaceState(null,'',location.pathname+location.search);
  });
  form.prepend(atlasAction);
  const details=form.closest('details');
  if(details)details.open=true;
  atlasAction.scrollIntoView({block:'center'});
  atlasAction.focus();
 }
 window.addEventListener('hashchange',offerAtlasExercise);
 function openEditor(p){
  editorGeneration++;
  form.elements.id.value=p.id;form.elements.title.value=p.title;form.elements.description.value=p.description;revision=p.revision;
  draft=p.items.map((x,sourceIndex)=>({...x,sourceIndex}));renderDraft();baseline=draftSignature();form.elements.title.focus();
 }
 const copyFlow=window.PhysioPlanCopy?.createCopyFlow({
  duplicate:id=>req(api+'/'+encodeURIComponent(id)+'/duplicate','POST',{}),reload:load,
  editorStamp:()=>JSON.stringify([editorGeneration,revision,draftSignature()]),
  mayOpen:()=>!form.querySelector('button[type=submit]')?.disabled,open:openEditor
 });
 async function copyForEditing(p){
  if(!mayDiscard())return;
  if(!copyFlow)throw Error('Kopiowanie niedostępne.');
  const result=await copyFlow.copy(p.id);
  status.textContent={
   busy:'Trwa tworzenie innej kopii. Poczekaj na wynik.',
   invalid:'Nieprawidłowy identyfikator konspektu.',
   uncertain:'Nie potwierdzono utworzenia kopii. Odśwież listę i sprawdź wynik przed ponowieniem.',
   'saved-not-listed':'Utworzono kopię, ale nie udało się potwierdzić jej na liście. Odśwież widok przed ponowieniem.',
   'saved-not-opened':'Utworzono kopię. Zachowano bieżącą edycję; otwórz kopię z listy.',
   opened:'Utworzono prywatną kopię. Możesz zmienić jej nazwę i zapisać zmiany.'
  }[result];
 }
 function showPlanSummary(card,plan){
  const summary=window.PhysioPlanCopy?.summary(plan);
  if(!summary)return;
  const seconds=summary.timedSeconds;
  el(card,'p','Ćwiczenia: '+summary.exercises+' • Sekcje: '+summary.sections+' • Kroki: '+summary.steps+' • odliczanie '+Math.floor(seconds/60)+' min '+seconds%60+' s • bez czasu: '+summary.manualSteps);
 }
 function downloadText(plan){
  if(!confirm('Zapisać lokalny plik tekstowy? Sprawdź, czy konspekt nie zawiera danych identyfikujących pacjenta.'))return;
  const content=PhysioPlanText.format(plan),blob=new Blob([content],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  try{const a=document.createElement('a');a.href=url;a.download='konspekt.txt';a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}
  status.textContent='Przygotowano lokalny plik tekstowy';
 }
 function download(plan){const {id,updatedAt,revision,...data}=plan;const blob=new Blob([JSON.stringify({format:'nextcloud-physiotherapy-plan',version:1,plan:data},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download='konspekt.json';a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}
 async function load(){const ticket=++loadTicket;window.PhysioProgramUI?.loading();let plans;try{plans=await req(api);}catch(e){if(ticket!==loadTicket)return;window.PhysioProgramUI?.unavailable();throw e;}if(ticket!==loadTicket)return;if(!Array.isArray(plans)||Array.from(plans).some(p=>!p||typeof p.id!=='string'||typeof p.title!=='string'||!Array.isArray(p.items)||Array.from(p.items).some(v=>!v||typeof v.title!=='string'))){window.PhysioProgramUI?.unavailable();throw Error('Nieprawidłowa odpowiedź listy konspektów');}output.replaceChildren();for(const p of plans){const a=el(output,'article');a.className='physio-item';a.dataset.planSearch=[p.title,p.description,...p.items.flatMap(v=>[v.title,v.section])].map(v=>String(v??'')).join(' ').normalize('NFKC').toLocaleLowerCase('pl');el(a,'h3',p.title);el(a,'p',p.description);showPlanSummary(a,p);for(const v of p.items){el(a,'h4',v.section+' – '+v.title);el(a,'p',v.instructions);if(v.precautions)el(a,'p','Ostrożność: '+v.precautions);el(a,'p',v.sets+' serii / '+v.repetitions+' powt. / '+v.durationSeconds+' s / przerwa '+v.restSeconds+' s');if(v.notes)el(a,'p',v.notes);}
 const controls=el(a,'div');controls.className='physio-plan-controls';
 if(p.chartUrl){
  const chart=new URL(p.chartUrl,location.href);
  delete p.chartUrl;
  if(chart.origin===location.origin&&chart.hash==='#chart-program-'+p.id){
   const link=el(controls,'a','Otwórz kartotekę pacjenta');
   link.href=chart.href;link.target='_blank';link.rel='noopener noreferrer';
  }
 }
 button(controls,'Edytuj',()=>{if(mayDiscard())openEditor(p);});button(controls,'Utwórz kopię do edycji',()=>copyForEditing(p));button(controls,'Utwórz kopię',async()=>{await req(api+'/'+encodeURIComponent(p.id)+'/duplicate','POST',{});try{await load();status.textContent='Utworzono kopię konspektu';}catch(e){status.textContent='Utworzono kopię, ale nie odświeżono listy. Odśwież widok zamiast ponawiać kopiowanie.';}});button(controls,'Udostępnij kontu',()=>window.PhysioPlanGrants.open(p));if(root.dataset.publicPreviewApi)button(controls,'Kopia dla pacjenta',()=>{if(!window.PhysioPublicReview)throw Error('Podgląd niedostępny');return window.PhysioPublicReview.open(p);});button(controls,'Odtwórz',()=>window.PhysioPlayerUI.open(p));button(controls,'JSON',()=>{if(confirm('Zapisać lokalny plik JSON? Sprawdź, czy konspekt nie zawiera danych identyfikujących pacjenta.'))download(p);});button(controls,'TXT',()=>downloadText(p));button(controls,'Drukuj / PDF',()=>{if(!confirm('Drukować konspekt lub zapisać PDF? Sprawdź, czy nie zawiera danych identyfikujących pacjenta.'))return;a.classList.add('physio-print-target');document.body.classList.add('physio-printing');try{window.print();}finally{a.classList.remove('physio-print-target');document.body.classList.remove('physio-printing');}});button(controls,'Usuń',async()=>{if(confirm('Usunąć konspekt?')){await req(api+'/'+encodeURIComponent(p.id),'DELETE');try{await load();status.textContent='Usunięto konspekt';}catch(e){status.textContent='Usunięto konspekt, ale nie odświeżono listy. Odśwież widok.';}}});
 }filterPlans();window.PhysioProgramUI?.update(plans);
 const source=/^#plan-source-([a-f0-9]{32}):([1-9][0-9]{0,9})$/.exec(globalThis.location?.hash||'');
 if(source && !planSearch.value){
  const index=plans.findIndex(p=>p.id===source[1]);
  if(index<0)status.textContent='Konspekt niedostępny. Zalecenia pozostają w kartotece.';
  else{
   const card=output.children[index];
   const note=document.createElement('strong');
   note.textContent=plans[index].revision===Number(source[2])
    ? 'Konspekt z kartoteki · wersja '+source[2]
    : 'Uwaga! Zalecenia pochodzą z wersji '+source[2]+'. Tu widzisz wersję '+plans[index].revision+'. Sprawdź treść w kartotece.';
   card.prepend(note);
   card.scrollIntoView({block:'start'});
  }
 }return plans;}
 form.addEventListener('submit',async e=>{e.preventDefault();if(form.checkValidity?.()===false)return;const b=form.querySelector('button[type=submit]');if(b.disabled)return;b.disabled=true;try{const submitted=draftSignature();const id=form.elements.id.value;const saved=await req(api+(id?'/'+encodeURIComponent(id):''),id?'PUT':'POST',{revision,plan:{title:form.elements.title.value,description:form.elements.description.value,items:draft}});if(draftSignature()===submitted)reset();else{if(!id&&!form.elements.id.value&&typeof saved?.id==='string'&&saved.id&&saved.revision===1){form.elements.id.value=saved.id;revision=1;}status.textContent='Zapisano poprzednią wersję. Zachowano nowsze zmiany w edytorze; przed ponownym zapisem sprawdź wersję konspektu.';await load().catch(()=>{});return;}try{await load();status.textContent='Zapisano konspekt';}catch(e){status.textContent='Zapisano konspekt, ale nie udało się odświeżyć listy. Odśwież widok przed kolejną edycją.';}}catch(e){status.textContent=e.status===409?'Konflikt wersji (HTTP 409). Zachowano zmiany. Porównaj konspekt z aktualną wersją przed ponownym zapisem.':e.message;}finally{b.disabled=false;}});
 const file=document.getElementById('physio-plan-import-file'),preview=document.getElementById('physio-plan-import-preview'),save=document.getElementById('physio-plan-import-save');
 let imported=null,importTicket=0,importBusy=false;
 file.addEventListener('change',async()=>{
  const ticket=++importTicket;imported=null;save.disabled=true;preview.replaceChildren();
  try{
   const selected=file.files[0];if(!selected)return;
   if(selected.size>1000000)throw Error('Limit pliku: 1 MB');
   const doc=JSON.parse(await selected.text());if(ticket!==importTicket)return;
   const p=doc?.plan;
   if(doc?.format!=='nextcloud-physiotherapy-plan'||doc.version!==1||typeof p?.title!=='string'||!p.title.trim()||!Array.isArray(p.items)||p.items.length<1||p.items.length>100)throw Error('Nieobsługiwany format konspektu');
   el(preview,'h3',p.title.slice(0,160));el(preview,'p',typeof p.description==='string'?p.description.slice(0,6000):'');
   for(const item of p.items){
    if(!item||typeof item.title!=='string'||!item.title.trim())throw Error('Nieprawidłowa pozycja');
    for(const [key,[label,max]] of Object.entries(fields)){if(item[key]!==undefined&&(!Number.isSafeInteger(item[key])||item[key]<0||item[key]>max))throw Error('Nieprawidłowy parametr: '+label);}
    el(preview,'h4',item.title.slice(0,160));
    for(const k of ['instructions','precautions','equipment','notes'])if(typeof item[k]==='string'&&item[k])el(preview,'p',item[k].slice(0,16000));
    el(preview,'p', ['sets','repetitions','durationSeconds','restSeconds'].map(k=>Number.isSafeInteger(item[k])?String(item[k]):'—').join(' / '));
   }
   imported=doc;save.disabled=importBusy;
  }catch(e){if(ticket===importTicket){preview.replaceChildren();el(preview,'p',e.message);}}
 });
 save.addEventListener('click',async()=>{
  if(!imported||importBusy||!confirm('Utworzyć nowy prywatny konspekt z tych danych? Zweryfikuj instrukcje i upewnij się, że nie zawierają danych pacjenta.'))return;
  importBusy=true;save.disabled=true;file.disabled=true;
  try{await req(api+'/import-snapshot','POST',{document:imported});imported=null;file.value='';preview.replaceChildren();try{await load();status.textContent='Zaimportowano nowy prywatny konspekt';}catch(e){status.textContent='Zaimportowano nowy prywatny konspekt, ale nie udało się odświeżyć listy. Odśwież widok zamiast ponawiać import.';}}
  catch(e){status.textContent=e.message;}finally{importBusy=false;file.disabled=false;save.disabled=!imported;}
 });
 button(form,'Nowy konspekt',()=>{if(mayDiscard())reset();});
 window.PhysioProgramUI?.attachReload(load);
 Promise.all([refreshCatalogue(),load()]).catch(e=>status.textContent=e.message);
})();
