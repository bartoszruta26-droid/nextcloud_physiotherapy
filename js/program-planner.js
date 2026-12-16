/* SPDX-License-Identifier: MIT */
(function(root){
 'use strict';
 const MAX_DAY=31,idPattern=/^[a-f0-9]{32}$/;
 const validDay=day=>Number.isSafeInteger(day)&&day>=1&&day<=MAX_DAY;
 function create(){
  const days=new Map();
  let plans=new Map(),ready=false;
  function replacePlans(input){
   plans=new Map();ready=false;
   if(!Array.isArray(input))return;
   const duplicates=new Set();
   for(const p of input){
    if(!p||typeof p.id!=='string'||!idPattern.test(p.id)||!Number.isSafeInteger(p.revision)||p.revision<1||typeof p.title!=='string'||!p.title.trim()||!Array.isArray(p.items)||p.items.length<1||p.items.length>100||Array.from(p.items).some(item=>!item||typeof item.title!=='string'||!item.title.trim()))continue;
    if(plans.has(p.id)){duplicates.add(p.id);continue;}
    plans.set(p.id,Object.freeze({...p,items:Object.freeze(p.items.map(item=>Object.freeze({...item})))}));
   }
   for(const id of duplicates)plans.delete(id);
   ready=true;
  }
  function state(entry){
   if(!ready)return 'unavailable';
   const plan=plans.get(entry.id);
   if(!plan)return 'missing';
   return plan.revision===entry.revision?'ready':'changed';
  }
  return Object.freeze({
   setPlans:replacePlans,
   unavailable(){plans=new Map();ready=false;},
   available(){return ready?Array.from(plans.values(),p=>({id:p.id,title:p.title,revision:p.revision})):[];},
   assign(day,id){
    if(!validDay(day))throw Error('Wybierz dzień od 1 do 31.');
    if(!ready||!plans.has(id))throw Error('Konspekt niedostępny. Odśwież listę.');
    const plan=plans.get(id);days.set(day,{id,revision:plan.revision,title:plan.title});
   },
   exists(day){return days.has(day);},
   move(from,to){
    if(!validDay(from)||!validDay(to)||!days.has(from)||days.has(to))return false;
    const entry=days.get(from);days.delete(from);days.set(to,entry);return true;
   },
   summary(){let readyCount=0;for(const entry of days.values())if(state(entry)==='ready')readyCount++;return {total:days.size,ready:readyCount,unavailable:days.size-readyCount};},
   remove(day){return validDay(day)&&days.delete(day);},
   clear(){days.clear();},
   list(){return Array.from(days,([day,entry])=>({day,...entry,state:state(entry)})).sort((a,b)=>a.day-b.day);},
   open(day){const entry=days.get(day);return entry&&state(entry)==='ready'?plans.get(entry.id):null;}
  });
 }
 function init(document,window){
  const panel=document.getElementById('physio-program');if(!panel)return null;
  const get=id=>document.getElementById('physio-program-'+id),day=get('day'),select=get('plan'),add=get('add'),clear=get('clear'),refresh=get('refresh'),list=get('list'),status=get('status');
  if(!day||!select||!add||!clear||!refresh||!list||!status)return null;
  const planner=create(),summary=get('summary');let reload=null,loading=false;
  const anchor=get('anchor'),mode=get('mode'),calendarStatus=get('calendar-status'),calendarList=get('calendar-list');
  const trainingTime=get('training-time'),trainingDuration=get('training-duration'),trainingMode=get('training-mode');
  if(trainingTime&&trainingDuration&&trainingMode){
   for(const field of [trainingTime,trainingDuration,trainingMode])field.addEventListener('change',renderCalendar);
  }
  const timingModel=window.PhysioProgramDayTiming&&window.PhysioProgramTrainingTime?window.PhysioProgramDayTiming.create(window.PhysioProgramTrainingTime):null;
  function defaults(){return {start:trainingTime.value,duration:Number(trainingDuration.value),mode:trainingMode.value};}
  const exportButton=get('calendar-export');
  const exportStatus=get('calendar-export-status');
  const exportIds=new Map(),assignmentIds=new Map();
  let nextAssignment=0;
  if(exportButton&&exportStatus)exportButton.addEventListener('click',()=>{
   try{
    const result=window.PhysioProgramCalendarPreview.create(window.PhysioProgramCalendarDates,planner,anchor.value,mode.value);
    if(result.blocked.length||result.outside.length||!result.sessions.length)throw Error('Sprawdź wszystkie dni programu przed eksportem.');
    const schedule=window.PhysioProgramTrainingSchedule.create(window.PhysioProgramCalendarDates,window.PhysioProgramTrainingTime);
    for(const session of result.sessions){
     const config=timingModel?timingModel.get(session.day,defaults()):defaults();
     const id=assignmentIds.get(session.day);
     if(!id)throw Error('Missing assignment identity');
     schedule.add({id,date:session.date,start:config.start,duration:config.duration,mode:config.mode,patientId:'local-draft',therapistId:'local-author',groupId:'local-group',planId:session.planId,revision:session.revision});
    }
    const pending=new Map(exportIds);
    const sessions=new Map(schedule.list().map(item=>[item.id,item]));
    const exporter=window.PhysioProgramCalendarExport.create(schedule,window.PhysioProgramCalendarTimezone,window.PhysioProgramCalendarEvent);
    const bundle=exporter.bundle({start:result.start,end:result.end,audience:'therapist',stamp:new Date().toISOString().replace(/\.\d{3}Z$/,'Z'),identity:id=>{
     const item=sessions.get(id),signature=JSON.stringify([item.date,item.start,item.duration,item.mode,item.planId,item.revision]);
     const old=pending.get(id);
     if(!old){const bytes=window.crypto.getRandomValues(new Uint8Array(16));pending.set(id,{uid:'physio-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join(''),sequence:0,signature});}
     else if(old.signature!==signature)pending.set(id,{...old,signature,sequence:old.sequence+1});
     return pending.get(id);
    }});
    if(!bundle.ics)throw Error('Nie można wyeksportować wszystkich treningów.');
    const url=window.URL.createObjectURL(new window.Blob([bundle.ics],{type:'text/calendar;charset=utf-8'}));
    try{const link=document.createElement('a');link.href=url;link.download='physiotherapy-'+result.start+'.ics';link.click();}finally{window.setTimeout(()=>window.URL.revokeObjectURL(url),1000);}
    for(const [id,value] of pending)exportIds.set(id,value);
    exportStatus.textContent='Przygotowano plik kalendarza. Zaimportuj go ręcznie do prywatnego kalendarza.';
   }catch(e){exportStatus.textContent='Eksport niedostępny. Sprawdź daty, godziny i aktualność konspektów.';}
  });
  function renderCalendar(){
   if(!anchor||!mode||!calendarStatus||!calendarList)return;
   calendarList.replaceChildren();
   if(exportButton)exportButton.disabled=true;
   if(exportStatus)exportStatus.textContent='';
   if(!anchor.value){calendarStatus.textContent='Wybierz datę podglądu.';return;}
   try{
    const result=window.PhysioProgramCalendarPreview.create(window.PhysioProgramCalendarDates,planner,anchor.value,mode.value);
    calendarStatus.textContent=result.start+' — '+result.end+'; gotowe: '+result.sessions.length+'; zablokowane: '+result.blocked.length+'; poza zakresem: '+result.outside.length;
    for(const session of result.sessions){
    let timing='';
    if(trainingTime&&trainingDuration&&trainingMode){
     const config=timingModel?timingModel.get(session.day,defaults()):defaults();
     const slot=window.PhysioProgramTrainingTime.slot(config.start,config.duration);
     const labels={home:'domowy',individual:'indywidualny',group:'grupowy'};
     if(!labels[config.mode])throw Error('Nieprawidłowy rodzaj treningu');
     timing=' — '+config.start+'–'+slot.end+' ('+labels[config.mode]+')';
    }
    const plan=planner.open(session.day);element(calendarList,'li',session.date+timing+' — '+plan.title+' (wersja '+session.revision+')');}
    if(exportButton)exportButton.disabled=loading||!result.sessions.length||!!result.blocked.length||!!result.outside.length;
   }catch(e){calendarList.replaceChildren();calendarStatus.textContent='Nie można przygotować podglądu.';}
  }
  if(anchor&&mode){anchor.addEventListener('change',renderCalendar);mode.addEventListener('change',renderCalendar);}
  function element(parent,tag,text){const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;}
  function render(){
   const selected=select.value,available=planner.available(),entries=planner.list();
   select.replaceChildren();element(select,'option','Wybierz konspekt').value='';
   for(const p of available)element(select,'option',p.title+' (wersja '+p.revision+')').value=p.id;
   select.value=available.some(p=>p.id===selected)?selected:'';
   select.disabled=!available.length;add.disabled=!select.value||!validDay(Number(day.value));clear.disabled=!entries.length;refresh.disabled=loading||!reload;
   list.replaceChildren();
   if(summary){const counts=planner.summary();summary.textContent='Przypisane dni: '+counts.total+' / '+MAX_DAY+'; gotowe: '+counts.ready+'; wymagają sprawdzenia: '+counts.unavailable+'.';}
   const labels={ready:'Gotowy',changed:'Zmieniona wersja — przypisz ponownie',missing:'Konspekt niedostępny',unavailable:'Lista niepotwierdzona'};
   for(const entry of entries){
    const row=element(list,'li','');
    element(row,'span','Dzień '+entry.day+': '+entry.title+' — '+labels[entry.state]+' ');
    const open=element(row,'button','Odtwórz');open.type='button';open.disabled=entry.state!=='ready';open.setAttribute('aria-label','Odtwórz dzień '+entry.day);
    open.addEventListener('click',()=>{try{const p=planner.open(entry.day);if(!p)throw Error('Konspekt nieaktualny. Odśwież listę.');if(!window.PhysioPlayerUI)throw Error('Odtwarzacz niedostępny.');window.PhysioPlayerUI.open(p);}catch(e){status.textContent=e.message;}});
    const review=element(row,'button','Kopia dla odbiorcy');review.type='button';review.disabled=entry.state!=='ready';review.setAttribute('aria-label','Przygotuj kopię konspektu z dnia '+entry.day);
    review.addEventListener('click',async()=>{try{const p=planner.open(entry.day);if(!p||p.id!==entry.id||p.revision!==entry.revision)throw Error('Konspekt nieaktualny. Odśwież listę.');if(!window.PhysioPublicReview)throw Error('Podgląd kopii niedostępny.');await window.PhysioPublicReview.open(p);}catch(e){status.textContent=e.message;}});
    for(const [delta,label] of [[-1,'Dzień wcześniej'],[1,'Dzień później']]){
     const target=entry.day+delta,move=element(row,'button',label);
     move.type='button';move.disabled=!validDay(target)||planner.exists(target);move.setAttribute('aria-label','Przenieś dzień '+entry.day+' na dzień '+target);
     move.addEventListener('click',()=>{if(!planner.move(entry.day,target))return;assignmentIds.set(target,assignmentIds.get(entry.day));assignmentIds.delete(entry.day);if(timingModel)timingModel.move(entry.day,target);day.value=String(target);render();status.textContent='Przeniesiono konspekt na dzień '+target+'.';day.focus();});
    }
    if(timingModel&&trainingTime&&trainingDuration&&trainingMode){
     const apply=element(row,'button','Ustaw godziny dnia');apply.type='button';
     apply.addEventListener('click',()=>{try{timingModel.set(entry.day,defaults());render();status.textContent='Zapisano ustawienia dnia '+entry.day+'.';}catch(e){status.textContent='Nieprawidłowe ustawienia godzin.';}});
     const reset=element(row,'button','Przywróć wspólne godziny');reset.type='button';
     reset.addEventListener('click',()=>{timingModel.remove(entry.day);render();});
    }
    const remove=element(row,'button','Usuń');remove.type='button';remove.setAttribute('aria-label','Usuń dzień '+entry.day);
    remove.addEventListener('click',()=>{planner.remove(entry.day);exportIds.delete(assignmentIds.get(entry.day));assignmentIds.delete(entry.day);if(timingModel)timingModel.remove(entry.day);render();day.focus();});
   }
   if(!entries.length)element(list,'li','Nie przypisano żadnego dnia.');
   renderCalendar();
  }
  day.addEventListener('input',render);select.addEventListener('change',render);
  add.addEventListener('click',()=>{
   try{const d=Number(day.value);if(planner.exists(d)&&!window.confirm('Zastąpić konspekt w dniu '+d+'?'))return;
    planner.assign(d,select.value);if(!assignmentIds.has(d))assignmentIds.set(d,String(++nextAssignment));status.textContent='Przypisano konspekt do dnia '+d+'.';render();
   }catch(e){status.textContent=e.message;}
  });
  clear.addEventListener('click',()=>{if(window.confirm('Wyczyścić program bieżącej sesji?')){planner.clear();assignmentIds.clear();exportIds.clear();if(timingModel)timingModel.clear();render();status.textContent='Wyczyszczono program.';}});
  refresh.addEventListener('click',async()=>{if(loading||!reload)return;try{await reload();}catch(e){status.textContent='Nie udało się odświeżyć listy konspektów.';}});
  render();
  return Object.freeze({
   attachReload(fn){reload=fn;render();},
   loading(){loading=true;planner.unavailable();render();status.textContent='Odświeżanie listy konspektów…';},
   unavailable(){loading=false;planner.unavailable();render();status.textContent='Lista konspektów niedostępna.';},
   update(plans){loading=false;planner.setPlans(plans);render();status.textContent='Lista konspektów odświeżona.';}
  });
 }
 const api=Object.freeze({create,init});
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PhysioProgramUI=init(document,root);
})(globalThis);

