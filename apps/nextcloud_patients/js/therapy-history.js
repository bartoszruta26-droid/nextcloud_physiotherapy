(() => {
 'use strict';
 const panel=document.getElementById('therapy-history');
 if(!panel)return;
 const body=panel.querySelector('[data-results]'),status=panel.querySelector('output'),next=panel.querySelector('[data-next]'),prev=panel.querySelector('[data-prev]');
 let patient=null,offset=0,request=null,hasMore=false;
 function reset(id=null){
  request?.abort();patient=id;offset=0;hasMore=false;body.replaceChildren();status.textContent='';next.disabled=prev.disabled=true;panel.open=false;
 }
 function add(parent,tag,value){const n=document.createElement(tag);n.textContent=value;parent.append(n);return n;}
 function renderPeriod(data,body){
  const entries=Object.entries(data.days);
  if(![7,28,29,30,31].includes(entries.length))throw Error();
  const number=v=>v==null?'brak danych':v.toLocaleString('pl-PL',{maximumFractionDigits:2});
  add(body,'h4',entries[0][0]+' – '+entries[entries.length-1][0]+' ('+data.zone+')');
  add(body,'p','Dni z sesją: '+data.activeDays+' · sesje ukończone: '+data.completed+' · przerwane: '+data.interrupted);
  add(body,'p','Ćwiczenia ukończone w zapisanych sesjach: '+data.exercisesCompleted+' / '+data.exercisesPlanned+
   ' · zgłoszone powtórzenia: '+number(data.repetitions)+' ('+data.repetitionEntries+' wpisów)');
  add(body,'p','Średnia trudność: '+number(data.meanDifficulty)+' ('+data.difficultyEntries+' ocen) · średnia zmiana bólu po minus przed: '+number(data.meanPainChange)+' ('+data.pairedPainCount+' par)');
  const table=add(body,'table','');
  add(table,'caption','Sesje dzienne. Brak zapisu nie przesądza o pominięciu treningu.');
  const header=add(table,'tr','');
  for(const label of ['Dzień','Ukończone','Przerwane','Łącznie'])add(header,'th',label).scope='col';
  const max=Math.max(1,...entries.map(([,d])=>d.completed+d.interrupted));
  for(const [date,d] of entries){
   const row=add(table,'tr','');
   add(row,'th',date).scope='row';add(row,'td',d.completed);add(row,'td',d.interrupted);
   const count=d.completed+d.interrupted;
   const bar=add(add(row,'td',''),'meter',String(count));
   bar.max=max;bar.value=count;bar.setAttribute('aria-label',date+' · liczba sesji');
  }
  status.textContent=data.sessions?'Raport gotowy.':'Brak sesji w tym okresie.';
 }
 const calendar=panel.querySelector('[data-period-date]');
 if(calendar&&panel.querySelector('[data-week]')&&panel.querySelector('[data-month]')){
  for(const [period,label] of [['week','Porównaj z poprzednim tygodniem'],['month','Porównaj z poprzednim miesiącem']]){
   const button=add(panel,'button',label);
   button.type='button';
   button.onclick=()=>load(0,period,true);
  }
  const today=new Date();
  calendar.value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
  panel.querySelector('[data-week]').onclick=()=>load(0,'week');
  panel.querySelector('[data-month]').onclick=()=>load(0,'month');
 }
 function comparePeriods(parent,before,after){
  const table=add(parent,'table','');
  add(table,'caption','Porównanie okresów · '+after.zone);
  const header=add(table,'tr','');
  for(const label of ['Miara',Object.keys(before.days).sort()[0],Object.keys(after.days).sort()[0],'Zmiana'])
   add(header,'th',label).scope='col';
  const format=n=>Number.isFinite(n)?n.toLocaleString('pl-PL',{maximumFractionDigits:2}):'—';
  const fields=[
   ['Dni z sesją','activeDays'],['Sesje','sessions'],['Ukończone','completed'],['Przerwane','interrupted'],
   ['Wykonane ćwiczenia','exercisesCompleted'],['Zaplanowane w sesjach','exercisesPlanned'],
   ['Powtórzenia','repetitions','repetitionEntries'],['Wpisy powtórzeń','repetitionEntries'],
   ['Średnia trudność','meanDifficulty','difficultyEntries'],['Oceny trudności','difficultyEntries'],
   ['Średnia zmiana bólu','meanPainChange','pairedPainCount'],['Pary ocen bólu','pairedPainCount']
  ];
  for(const [name,key,count] of fields){
   const row=add(table,'tr','');
   add(row,'th',name).scope='row';
   const [a,b]=[before,after].map(d=>count && !d[count]?null:d[key]);
   for(const v of [a,b,Number.isFinite(a)&&Number.isFinite(b)?b-a:null])add(row,'td',format(v));
  }
  const frequency=add(parent,'table','');
  add(frequency,'caption','Dni z sesją / wystąpienia dnia w okresie');
  const head=add(frequency,'tr','');
  for(const label of ['Dzień','Poprzedni okres','Wybrany okres'])add(head,'th',label).scope='col';
  for(const [index,name] of ['Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota','Niedziela'].entries()){
   const row=add(frequency,'tr','');
   add(row,'th',name).scope='row';
   for(const period of [before,after]){
    const days=Object.entries(period.days).filter(([date])=>new Date(date+'T00:00:00Z').getUTCDay()===(index+1)%7);
    const active=days.filter(([,d])=>d.completed+d.interrupted>0).length;
    add(row,'td',active+' / '+days.length);
   }
  }
  add(parent,'p','Zmiana = wybrany okres minus poprzedni. Bieżący okres może jeszcze trwać. Kreska oznacza brak danych.');
 }
 function previousStart(date,period){
  const first=new Date(date+'T00:00:00Z');
  if(period==='week')first.setUTCDate(first.getUTCDate()-7);
  else first.setUTCMonth(first.getUTCMonth()-1,1);
  return first.toISOString().slice(0,10);
 }
 async function load(page,period=null,compare=false){
  if(!/^[a-f0-9]{32}$/.test(patient||''))return;
  request?.abort();const token=request=new AbortController();
  next.disabled=prev.disabled=true;status.textContent='Wczytywanie…';
  try{
   const url=new URL(panel.dataset.url.replace('PATIENTID',patient),location.href);
   if(url.origin!==location.origin)throw Error();
   if(period){
    url.pathname+='/period';
    url.searchParams.set('period',period);
    url.searchParams.set('date',calendar.value);
    url.searchParams.set('zone',Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC');
   }else url.searchParams.set('offset',String(page));
   async function read(url){
   const response=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error',headers:{Accept:'application/json',requesttoken:OC.requestToken},signal:token.signal});
   if(!response.ok)throw Error();
   return response.json();
   }
   const data=await read(url);
   if(token.signal.aborted)return;
   let earlier=null;
   if(compare && period){
    const first=Object.keys(data.days).sort()[0];
    url.searchParams.set('date',previousStart(first,period));
    earlier=await read(url);
    if(earlier.zone!==data.zone || Object.keys(earlier.days).sort().at(-1)>=first)throw Error();
   }
   if(token.signal.aborted)return;
   if(period){
    const fragment=document.createDocumentFragment();
    if(earlier)comparePeriods(fragment,earlier,data);
    renderPeriod(data,fragment);
    if(earlier){renderPeriod(earlier,fragment);status.textContent='Porównanie gotowe.';}
    body.replaceChildren(fragment);
    return;
   }
   if(!Array.isArray(data.items)||data.items.length>50)throw Error();
   const pageContent=document.createDocumentFragment();
   for(const row of data.items){
    const s=row.session;
    if(!s||!Array.isArray(s.items))throw Error();
    const card=add(pageContent,'article','');
    add(card,'h4',new Date(row.createdAt*1000).toLocaleString('pl-PL')+' — '+(s.status==='completed'?'Ukończona':'Przerwana'));
    add(card,'p','Wersja programu: '+row.revision+' · Ćwiczenia: '+s.items.filter(i=>i.completed).length+'/'+s.plannedCount);
    add(card,'p','Ból przed: '+(s.painBefore??'—')+' · po: '+(s.painAfter??'—'));
    if(s.comment)add(card,'p',s.comment);
    const list=add(card,'ul','');
    for(const i of s.items)add(list,'li','Ćwiczenie '+(i.index+1)+' · '+(i.completed?'ukończone':'nieukończone')+' · powtórzenia: '+(i.repetitions??'—')+' · czas (s): '+(i.durationSeconds??'—')+' · trudność: '+(i.difficulty??'—'));
    const record=globalThis.PatientSessionRecord,patientId=patient;
    if(record?.allowed(patientId)){
     const save=add(card,'button','Zapisz wynik w dokumentacji');
     save.type='button';
     const feedback=add(card,'p','');
     feedback.setAttribute('role','status');
     save.onclick=async()=>{
      if(token.signal.aborted||patient!==patientId||!record.allowed(patientId))return;
      if(!confirm('Dodać do otwartej kartoteki trwały wpis z relacją pacjenta, w tym komentarzem i wynikami ćwiczeń?'))return;
      save.disabled=true;
      feedback.textContent='Zapisywanie…';
      try{
       feedback.textContent=await record.save(patientId,row.id);
       save.textContent='Zapisano w dokumentacji';
      }catch{
       feedback.textContent='Nie potwierdzono zapisu. Sprawdź, czy wynik już istnieje, i odśwież kartotekę przed ponowieniem.';
       save.disabled=false;
      }
     };
    }
   }
   body.replaceChildren(pageContent);
   offset=page;hasMore=Boolean(data.hasMore);
   prev.disabled=offset===0;next.disabled=!hasMore;status.textContent=data.items.length?'':'Brak sesji na tej stronie.';
  }catch{if(!token.signal.aborted){status.textContent='Nie można pobrać historii rehabilitacji.';prev.disabled=offset===0;next.disabled=!hasMore;}}
 }
 panel.querySelector('[data-load]').onclick=()=>load(0);
 prev.onclick=()=>load(Math.max(0,offset-50));next.onclick=()=>load(offset+50);
 const chart=document.getElementById('chart-programs');
 if(!chart){globalThis.PatientTherapyHistory={reset};return;}
 const find=key=>chart.querySelector(key);
 const historyBox=find('[data-history]'),editor=find('[data-editor]'),message=find('output');
 const select=find('select'),title=find('input'),start=find('[data-start]');
 const back=find('[data-back]'),forward=find('[data-forward]');
 let generation=0,page=0,templates=[],busy=false,activePage=0;
 const activeBox=add(chart,'section','');
 add(activeBox,'h3','Aktywne programy');
 const activeRows=add(activeBox,'div','');
 const activeStatus=add(activeBox,'p','');
 const activeLoad=add(activeBox,'button','Odśwież aktywne programy');
 const activePrev=add(activeBox,'button','Poprzednia strona');
 const activeNext=add(activeBox,'button','Następna strona');
 for(const b of [activeLoad,activePrev,activeNext])b.type='button';
 activePrev.disabled=activeNext.disabled=true;
 const refs=new Map();
 const selection=add(chart,'div','');
 function attach(entry,label){
  if(busy||!patient)return;
  const key=entry.kind==='visit'?'visitId':entry.id;
  chart.open=true;
  if(refs.has(key)&&refs.get(key).id===entry.id){message.textContent='Wpis jest już wybrany.';return;}
  if(key==='visitId'&&refs.has(key)&&!confirm('Zastąpić wcześniej wybraną wizytę?'))return;
  if(key!=='visitId'&&refs.size-Number(refs.has('visitId'))>=12){message.textContent='Możesz wybrać do 12 wyników.';return;}
  message.textContent='';
  refs.set(key,{id:entry.id,label:label+' · '+entry.eventDate+' · '+entry.id.slice(0,8)});
  selection.replaceChildren();
  for(const [field,ref] of refs){
   const line=add(selection,'p',ref.label+' ');
   const remove=add(line,'button','Odłącz');remove.type='button';
   remove.onclick=()=>{if(busy)return;refs.delete(field);line.remove();};
  }
  chart.open=true;chart.scrollIntoView({block:'nearest'});
 }
 function clearChart(id){
  refs.clear();selection.replaceChildren();
  activePage=0;activeRows.replaceChildren();activeStatus.textContent='';activePrev.disabled=activeNext.disabled=true;
  reset(id);generation++;page=0;templates=[];busy=false;
  chart.open=false;editor.hidden=true;select.replaceChildren();title.value='';
  historyBox.replaceChildren();find('[data-preview]').replaceChildren();message.textContent='';
  back.disabled=forward.disabled=true;start.disabled=false;
 }
 async function run(action){
  if(busy||!/^[a-f0-9]{32}$/.test(patient||''))return;
  const ticket=generation;busy=true;message.textContent='Proszę czekać…';
  try{
   await action(async (path,payload)=>{
    const url=new URL(path,location.href);
    if(url.origin!==location.origin)throw Error();
    const response=await fetch(url,{credentials:'same-origin',cache:'no-store',redirect:'error',
     method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined,
     headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken}});
    if(!response.ok)throw Error();
    const data=await response.json();
    if(ticket!==generation)throw Error();
    return data;
   });
  }catch{if(ticket===generation)message.textContent='Nie potwierdzono operacji. Odśwież historię przed ponowieniem.';}
  finally{if(ticket===generation)busy=false;}
 }
 const endpoint=()=>chart.dataset.api.replace('PATIENTID',patient);
 function renderItems(box,items){
  for(const i of items)add(box,'p',i.title+' · serie '+i.sets+' · powtórzenia '+i.repetitions+' · czas '+i.durationSeconds+' s · przerwa '+i.restSeconds+' s '+(i.notes||''));
 }
 function link(box,id,revision){
  if(!/^[a-f0-9]{32}$/.test(id))throw Error();
  const url=new URL(chart.dataset.page,location.href);
  if(url.origin!==location.origin)throw Error();
  url.hash='plan-source-'+id+':'+revision;
  add(box,'a','Otwórz bieżący konspekt').href=url.href;
 }
 function actionButton(parent,label,fn){
  const button=add(parent,'button',label);
  button.type='button';button.onclick=fn;
 }
 function offer(row){
  const peer=prompt('Podaj dokładny login terapeuty odbierającego program.')?.trim();
  if(!peer||!confirm('Przekazać '+peer+' program „'+row.plan.title+'” w wersji '+row.revision+' wraz z opisem i notatkami? Po odbiorze utracisz edycję. Historia pozostanie w kartotece. Najpierw odwołaj aktywne udostępnienia.'))return;
  run(async request=>{
   const result=await request(endpoint()+'/handoff',{action:'offer',peer,program:row.plan_id,revision:Number(row.revision)});
   message.textContent='Kod ważny 15 minut. Przekaż go poufnie po potwierdzeniu tożsamości pacjenta i terapeuty. '+result.code;
  });
 }
 if(chart.dataset.manage==='yes')actionButton(chart,'Odbierz program terapeuty',()=>{
  const peer=prompt('Podaj login terapeuty przekazującego program.')?.trim();
  if(!peer)return;
  const code=prompt('Wprowadź jednorazowy kod przekazania.')?.trim();
  if(!code||!confirm('Czy potwierdzono z terapeutą '+peer+', że program dotyczy pacjenta z otwartej kartoteki? Odbiór przeniesie program do tej kartoteki.'))return;
  run(async request=>{
   const result=await request(endpoint()+'/handoff',{action:'accept',peer,code});
   message.textContent='Odebrano program. ';link(message,result.id,1);
  });
 });
 function showActive(target){
  return run(async read=>{
   const data=await read(endpoint()+'/active?offset='+target);
   if(!Array.isArray(data.items)||data.items.length>50||typeof data.hasMore!=='boolean')throw Error();
   const fragment=document.createDocumentFragment();
   for(const row of data.items){
    if(typeof row.title!=='string'||!Number.isSafeInteger(row.revision)||row.revision<1||!Number.isSafeInteger(row.exerciseCount))throw Error();
    const card=add(fragment,'article','');
    add(card,'h4',row.title);
    add(card,'p','Wersja '+row.revision+' · Ćwiczenia: '+row.exerciseCount);
    link(card,row.id,row.revision);
   }
   activeRows.replaceChildren(fragment);
   activePage=target;activePrev.disabled=target===0;activeNext.disabled=!data.hasMore;
   activeStatus.textContent=data.items.length?'':'Brak aktywnych programów na tej stronie.';
   message.textContent='';
  });
 }
 activeLoad.onclick=()=>showActive(0);
 activePrev.onclick=()=>showActive(Math.max(0,activePage-50));
 activeNext.onclick=()=>showActive(activePage+50);
 function compareVersions(box,older,newer){
  const before=older.plan,after=newer.plan;
  const report=add(box,'section','');
  add(report,'h4','Porównanie wersji '+older.revision+' → '+newer.revision);
  for(const field of ['title','description']){
   if(before[field]!==after[field])add(report,'p',(field==='title'?'Nazwa':'Opis')+': '+(before[field]||'—')+' → '+(after[field]||'—'));
  }
  const fields={title:'Ćwiczenie',sets:'Serie',repetitions:'Powtórzenia',durationSeconds:'Czas (s)',restSeconds:'Przerwa (s)',notes:'Notatki'};
  const rowId=entry=>typeof entry?.exerciseId==='string'&&/^[a-f0-9]{32}$/.test(entry.exerciseId)?entry.exerciseId:null;
  function indexItems(items){
   const byId=new Map(),unidentified=[];
   for(const [index,entry] of items.entries()){
    const id=rowId(entry),row={entry,position:index+1};
    if(id===null){unidentified.push(row);continue;}
    if(!byId.has(id))byId.set(id,[]);
    byId.get(id).push(row);
   }
   return {byId,unidentified};
  }
  const previous=indexItems(before.items),current=indexItems(after.items);
  const oldOrder=[],newOrder=[];
  const describeRows=rows=>rows.map(({entry,position})=>position+'. '+(entry?.title||'—')).join(', ')||'—';
  let changes=0;
  function uncertain(left,right,reason){
   add(report,'p','Nie można jednoznacznie porównać pozycji ('+reason+'). Przed: '+describeRows(left)+'; po: '+describeRows(right)+'.');
   changes++;
  }
  if(previous.unidentified.length||current.unidentified.length)uncertain(previous.unidentified,current.unidentified,'brak poprawnego identyfikatora');
  for(const [id,left] of previous.byId){
   const right=current.byId.get(id)||[];
   if(left.length>1||right.length>1){uncertain(left,right,'powtórzone ćwiczenie');continue;}
   const [{entry:a,position:from}]=left;
   if(!right.length){add(report,'p','Usunięto pozycję '+from+': '+a.title);changes++;continue;}
   const [{entry:b,position:to}]=right;
   oldOrder.push(id);
   for(const [key,label] of Object.entries(fields)){
    if((a[key]??'')!==(b[key]??'')){
     const position=from===to?String(to):from+' → '+to;
     add(report,'p','Pozycja '+position+' · '+label+': '+(a[key]??'—')+' → '+(b[key]??'—'));changes++;
    }
   }
  }
  for(const [id,right] of current.byId){
   const left=previous.byId.get(id);
   if(left){if(left.length===1&&right.length===1)newOrder.push(id);continue;}
   if(right.length>1){uncertain([],right,'powtórzone ćwiczenie');continue;}
   const [{entry,position}]=right;
   add(report,'p','Dodano pozycję '+position+': '+entry.title);changes++;
  }
  if(oldOrder.some((id,i)=>id!==newOrder[i])){
   add(report,'p','Zmieniono kolejność wspólnych, jednoznacznie dopasowanych pozycji.');changes++;
  }
  if(!changes)add(report,'p','Brak zmian porównywanych parametrów ćwiczeń.');
 }
 function show(target){
  return run(async read=>{
   const data=await read(endpoint()+'?offset='+target);
   historyBox.replaceChildren();
   const versions=new Map(data.items.map(row=>[row.plan_id+':'+row.revision,row]));
   for(const row of data.items){
    const box=add(historyBox,'details','');
    add(box,'summary',row.plan.title+' · wersja '+row.revision+' · '+new Date(row.created_at*1000).toLocaleString('pl-PL'));
    const opened=new Map()
    const combined=add(box,'div','')
    function refreshModels(){
     combined.replaceChildren()
     if(opened.size<2)return
     add(combined,'p','Modele z rozwiniętych badań neurologicznych bez sprostowań')
     globalThis.PatientNeurology.scene(combined,[...opened.values()].flat())
    }
    for(const ref of row.plan.references||[]){
     const labels={visit:'Wizyta',assessment:'Ocena',examination:'Badanie przedmiotowe',result:'Wynik badania',measurement:'Pomiar',functional_scale:'Skala funkcjonalna',neurology:'Badanie neurologiczne'};
     const details=add(box,'details','');
     add(details,'summary',(labels[ref.kind]||'Wpis')+' · '+ref.date+' · '+ref.id.slice(0,8));
     const patientId=patient;
     details.ontoggle=async()=>{
      opened.delete(details)
      refreshModels()
      details.querySelector('section')?.remove();
      if(!details.open||patientId!==patient||!details.isConnected)return;
      const view=add(details,'section','');
      view.setAttribute('aria-live','polite');
      const ids=await globalThis.PatientProgramSource(view,patientId,ref)
      if(view.isConnected&&details.open&&patientId===patient&&ids?.length){
       opened.set(details,ids)
       refreshModels()
      }
     };
    }
    add(box,'p',row.plan.description);renderItems(box,row.plan.items);link(box,row.plan_id,row.revision);
    const older=versions.get(row.plan_id+':'+(Number(row.revision)-1));
    if(older){
     const comparison=add(box,'div','');
     actionButton(box,'Porównaj z poprzednią wersją',()=>{comparison.replaceChildren();compareVersions(comparison,older,row);});
    }
    if(chart.dataset.manage==='yes'){
     actionButton(box,'Przekaż aktualną wersję terapeucie',()=>offer(row));
     actionButton(box,'Unieważnij kody tego programu',()=>run(async request=>{
      await request(endpoint()+'/handoff',{action:'cancel',program:row.plan_id});
      message.textContent='Unieważniono oczekujące kody programu.';
     }));
    }
   }
   page=target;back.disabled=!page;forward.disabled=!data.hasMore;
   message.textContent=data.items.length?'':'Brak programów utworzonych z kartoteki.';
  });
 }
 find('[data-refresh]').onclick=()=>show(0);
 back.onclick=()=>show(Math.max(0,page-50));forward.onclick=()=>show(page+50);
 select.onchange=()=>{
  const preview=find('[data-preview]');preview.replaceChildren();
  const plan=templates[select.selectedIndex];if(plan)renderItems(preview,plan.items);
 };
 find('[data-fetch]').onclick=()=>run(async read=>{
  templates=await read(chart.dataset.plans);
  select.replaceChildren(...templates.map(p=>new Option(p.title+' · v'+p.revision,p.id)));
  editor.hidden=!templates.length;select.onchange();
  message.textContent=templates.length?'':'Brak własnych konspektów.';
 });
 start.onclick=()=>run(async read=>{
  const plan=templates[select.selectedIndex];
  if(!plan||!title.value.trim()){message.textContent='Wybierz konspekt i podaj nazwę.';return;}
  const result=await read(endpoint(),{source:plan.id,revision:plan.revision,title:title.value.trim(),visitId:refs.get('visitId')?.id||'',
   resultIds:Array.from(refs.keys()).filter(key=>key!=='visitId')});
  refs.clear();selection.replaceChildren();editor.hidden=true;title.value='';message.textContent='Utworzono program. ';
  link(message,result.id,1);
 });
 globalThis.PatientTherapyHistory={reset:clearChart,attach:chart.dataset.manage==="yes"?attach:null};
})();
