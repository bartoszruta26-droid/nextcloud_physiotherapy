/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const header=['date','loinc','name','value','unit','low','high'];
 function decimal(text,optional=false){
  if(optional&&!text)return null;
  if(!/^-?\d+(?:[.,]\d+)?$/.test(text)||text.replace(/\D/g,'').length>15)
   throw Error('Oczekiwano liczby z maksymalnie 15 cyframi.');
  return Number(text.replace(',','.'));
 }
 function observation(line,today){
  const cells=line.split('\t').map(s=>s.trim());
  if(cells.length!==7)throw Error('Wymagane jest siedem kolumn.');
  const [date,loinc,name,result,unit,min,max]=cells;
  const time=Date.parse(date);
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date||date>today)
   throw Error('Nieprawidłowa data badania.');
  if(!/^\d{1,10}-\d$/.test(loinc))throw Error('Nieprawidłowy format LOINC.');
  if(!name||new TextEncoder().encode(name).length>200||/[\x00-\x1f\uFFFD]/.test(name))
   throw Error('Sprawdź nazwę badania.');
  if(!/^[A-Za-z0-9%/.*^(){}+\[\]_-]{1,40}$/.test(unit))throw Error('Sprawdź jednostkę.');
  const value=decimal(result),low=decimal(min,true),high=decimal(max,true);
  if(low!==null&&high!==null&&low>high)throw Error('Odwrócone granice zakresu.');
  return {date,loinc,name,value,unit,low,high};
 }
 function parse(text,today=new Date().toISOString().slice(0,10)){
  if(text.length>65536)throw Error('Przekroczono limit rozmiaru.');
  const lines=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n+$/,'').split('\n');
  if(lines.shift()!==header.join('\t'))throw Error('Nieprawidłowy nagłówek TSV.');
  if(!lines.length||lines.length>100)throw Error('Wymagane jest od 1 do 100 wyników.');
  const seen=new Set();
  return lines.map((line,i)=>{
   try{
    const row=observation(line,today);
    const key=JSON.stringify(row);
    if(seen.has(key))throw Error('Powtórzony wynik w pliku.');
    seen.add(key);
    return row;
   }catch(error){throw Error('Wiersz '+(i+2)+' · '+error.message);}
  });
 }
 function confirmed(result,revision,count){
  return result?.revision===revision+1&&Array.isArray(result.ids)&&result.ids.length===count&&
   result.ids.every(id=>typeof id==='string'&&id.length>0)&&new Set(result.ids).size===count;
 }
 function conflictLines(positions,count){
  if(!Array.isArray(positions)||!positions.length||positions.length>count||
   !positions.every(p=>Number.isInteger(p)&&p>=1&&p<=count))throw Error();
  return [...new Set(positions)].sort((a,b)=>a-b).map(p=>p+1);
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={parse,confirmed,conflictLines};return;}
 const panel=document.getElementById('lab-import');
 if(!panel)return;
 const file=panel.querySelector('input[type=file]');
 const accept=panel.querySelector('input[type=checkbox]');
 const save=panel.querySelector('[data-save]');
 const status=panel.querySelector('[role=status]');
 const preview=panel.querySelector('div');
 let generation=0,send=null,rows=[],busy=false;
 function clear(){
  generation++;
  rows=[];
  accept.checked=false;
  accept.disabled=save.disabled=true;
  preview.replaceChildren();
  status.textContent='';
 }
 function reset(handler=null){
  clear();
  send=handler;
  busy=false;
  file.value='';
  file.disabled=false;
  panel.hidden=!handler;
  panel.open=false;
 }
 function display(){
  const table=document.createElement('table');
  const head=table.createTHead().insertRow();
  for(const title of ['Data','LOINC','Badanie','Wynik','Jednostka','Od','Do']){
   const th=document.createElement('th');
   th.scope='col';
   th.textContent=title;
   head.append(th);
  }
  const body=table.createTBody();
  for(const row of rows){
   const tr=body.insertRow();
   for(const key of header)tr.insertCell().textContent=row[key]??'—';
  }
  preview.append(table);
  status.textContent='Wyniki do sprawdzenia · '+rows.length;
  accept.disabled=false;
 }
 file.onchange=async()=>{
  if(busy||!send)return;
  clear();
  const ticket=generation,item=file.files[0];
  if(!item)return;
  if(item.size>65536){status.textContent='Maksymalny rozmiar to 64 KiB.';return;}
  try{
   const bytes=await item.arrayBuffer();
   if(ticket!==generation)return;
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   rows=parse(text);
   display();
  }catch(error){
   if(ticket===generation)status.textContent=error instanceof TypeError?'Sprawdź kodowanie UTF-8.':error.message;
  }
 };
 accept.onchange=()=>{save.disabled=busy||!accept.checked||!rows.length;};
 panel.querySelector('[data-clear]').onclick=()=>{
  if(!busy){clear();file.value='';}
 };
 save.onclick=async()=>{
  if(!send||busy||!rows.length||!accept.checked)return;
  const ticket=generation,count=rows.length;
  busy=file.disabled=accept.disabled=save.disabled=true;
  status.textContent='Zapisywanie…';
  try{
   const response=await send(rows,confirmed);
   if(ticket!==generation)return;
   if(response?.error==='duplicate_observations'){
    const lines=conflictLines(response.positions,count);
    for(const line of lines){
     const cell=preview.querySelector('tbody').rows[line-2].cells[0];
     cell.append(' · powtórzenie');
    }
    status.textContent='Nic nie zapisano. Sprawdź wiersze TSV nr '+lines.join(', ')+'. Wybierz poprawiony plik.';
    file.value='';
    accept.checked=false;
    busy=file.disabled=false;
    return;
   }
   if(ticket!==generation)return;
   clear();
   file.value='';
   busy=file.disabled=false;
   status.textContent='Zapisano wyników · '+count;
  }catch{
   if(ticket!==generation)return;
   clear();
   file.value='';
   status.textContent='Brak potwierdzenia zapisu. Otwórz ponownie kartotekę i sprawdź historię przed ponowieniem.';
  }
 };
 panel.querySelector('[data-template]').onclick=()=>{
  const link=document.createElement('a');
  const blob=new Blob([header.join('\t')+'\r\n'],{type:'text/tab-separated-values;charset=utf-8'});
  link.href=URL.createObjectURL(blob);
  link.download='laboratorium.tsv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 };
 globalThis.PatientLabImport={reset};
})();
