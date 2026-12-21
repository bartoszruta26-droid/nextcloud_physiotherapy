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
})();
