/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 function attach(parent, grant, api) {
  const el=(p,t,v)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;p.append(n);return n;};
  const details=el(parent,'details');el(details,'summary','Monitorowanie terapii');
  const form=el(details,'form');
  const field=(label,type,value)=>{const l=el(form,'label',label+' ');const n=el(l,'input');n.type=type;n.value=value;n.required=true;return n;};
  const today=new Date().toISOString().slice(0,10);
  const from=field('Od','date',new Date(Date.now()-29*86400000).toISOString().slice(0,10));
  const until=field('Do','date',today);
  const period=el(el(form,'label','Grupowanie '),'select');
  for(const [v,t] of [['week','Tygodniowo'],['month','Miesięcznie']]){const o=el(period,'option',t);o.value=v;}
  const submit=el(form,'button','Pobierz raport');submit.type='submit';
  const status=el(details,'p');status.setAttribute('role','status');
  const output=el(details,'div');let serial=0,controller=null;
  const percent=v=>v==null?'Brak danych':Math.round(v*100)+'%';
  const pain=v=>v==null?'Brak danych':Number(v).toFixed(1);
  function render(report){
   const s=report.statistics;output.replaceChildren();
   const dl=el(output,'dl');
   for(const [k,v] of [['Sesje',s.sessions],['Ukończone',s.completed],['Przerwane',s.interrupted],['Wykonane ćwiczenia',s.exercisesCompleted+' / '+s.exercisesPlanned],['Realizacja ćwiczeń',percent(s.exerciseCompletionRate)],['Średnia zmiana bólu (po minus przed)',pain(s.meanPainChange)],['Pomiary bólu w parach',s.pairedPainCount]]){el(dl,'dt',k);el(dl,'dd',String(v));}
   el(output,'p','Okresy UTC. Brak sesji nie oznacza braku realizacji zaleceń. Wyniki zgłaszane przez odbiorcę.');
   const table=el(output,'table');el(table,'caption','Realizacja w kolejnych okresach');
   const head=el(el(table,'thead'),'tr');for(const t of ['Okres','Sesje','Ukończone','Realizacja','Zmiana bólu']){const h=el(head,'th',t);h.scope='col';}
   const body=el(table,'tbody');
   for(const row of report.periods){const a=row.statistics,tr=el(body,'tr');el(tr,'td',row.period);el(tr,'td',String(a.sessions));el(tr,'td',String(a.completed));const cell=el(tr,'td',percent(a.exerciseCompletionRate));if(a.exerciseCompletionRate!=null){const bar=el(cell,'progress');bar.max=1;bar.value=a.exerciseCompletionRate;bar.setAttribute('aria-label','Realizacja '+row.period);}el(tr,'td',pain(a.meanPainChange));}
   if(report.periods.length){
    const chart=el(output,'details');
    el(chart,'summary','Przerwane sesje i dostępność pomiarów bólu');
    const series=el(chart,'table');
    el(series,'caption','Udział w zarejestrowanych sesjach');
    const header=el(el(series,'thead'),'tr');
    for(const title of ['Okres','Przerwane','Z pomiarem przed i po'])el(header,'th',title).scope='col';
    const rows=el(series,'tbody');
    for(const {period:label,statistics:data} of report.periods){
     const line=el(rows,'tr');
     el(line,'th',label).scope='row';
     for(const [key,name] of [['interrupted','Przerwane'],['pairedPainCount','Pary pomiarów']]){
      const cell=el(line,'td');
      const count=data[key],total=data.sessions;
      if(!Number.isInteger(count)||!(total>0)||count<0||count>total){cell.textContent='Brak danych';continue;}
      cell.textContent=count+' / '+total+' ('+percent(count/total)+') ';
      const bar=el(cell,'meter');
      bar.max=total;bar.value=count;
      bar.setAttribute('aria-label',name+' · '+label);
     }
    }
   }
   if(report.periods.length>1){
    const panel=el(output,'fieldset');
    el(panel,'legend','Porównanie okresów');
    const choose=(label,index)=>{
     const select=el(el(panel,'label',label+' '),'select');
     report.periods.forEach((row,i)=>{el(select,'option',row.period).value=String(i);});
     select.value=String(index);
     return select;
    };
    const first=choose('Punkt odniesienia',0);
    const second=choose('Porównaj z',report.periods.length-1);
    const result=el(panel,'div');
    result.setAttribute('aria-live','polite');
    function compare(){
     result.replaceChildren();
     if(first.value===second.value){el(result,'p','Wybierz dwa różne okresy.');return;}
     const a=report.periods[first.value].statistics,b=report.periods[second.value].statistics;
     const list=el(result,'dl');
     for(const [key,label,factor] of [
      ['sessions','Sesje',1],['completed','Ukończone',1],['interrupted','Przerwane',1],
      ['exercisesCompleted','Wykonane ćwiczenia',1],['exerciseCompletionRate','Realizacja w p.p.',100],
      ['meanPainChange','Średnia zmiana bólu',1],['pairedPainCount','Pary pomiarów bólu',1]
     ]){
      el(list,'dt',label);
      const delta=[a[key],b[key]].every(Number.isFinite)?Math.round((b[key]-a[key])*factor*100)/100:null;
      el(list,'dd',delta===null?'Brak danych':(delta>0?'+':'')+delta.toLocaleString('pl-PL'));
     }
    }
    el(panel,'p','Drugi okres minus pierwszy. Okresy na krańcach zakresu mogą być niepełne.');
    first.onchange=second.onchange=compare;
    compare();
   }
   if(!report.periods.length)el(output,'p','Brak zarejestrowanych sesji w tym okresie.');
  }
  form.addEventListener('submit',async e=>{
   e.preventDefault();const ticket=++serial;controller?.abort();controller=new AbortController();output.replaceChildren();
   const a=Date.parse(from.value+'T00:00:00Z')/1000,b=Date.parse(until.value+'T00:00:00Z')/1000+86400;
   if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b-a>366*86400){status.textContent='Wybierz prawidłowy okres do 366 dni.';return;}
   status.textContent='Pobieranie…';submit.disabled=true;
   try{const q=new URLSearchParams({from:String(a),until:String(b),period:period.value});
    const response=await fetch(api+'/'+encodeURIComponent(grant.id)+'/sessions/report?'+q,{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json',requesttoken:OC.requestToken},signal:controller.signal});
    if(!response.ok)throw Error('HTTP '+response.status);
    const report=await response.json();if(ticket!==serial||!details.open||!details.isConnected)return;
    render(report);status.textContent='Raport pobrany.';
   }catch(e){if(ticket===serial&&e.name!=='AbortError')status.textContent='Raport niedostępny.';}
   finally{if(ticket===serial)submit.disabled=false;}
  });
  details.addEventListener('toggle',()=>{if(!details.open){serial++;controller?.abort();output.replaceChildren();status.textContent='';submit.disabled=false;}});
 }
 window.PhysioTherapyReport={attach};
})();
