/* SPDX-License-Identifier: MIT */
(() => {
 'use strict';
 const root=document.getElementById('physio-app');if(!root)return;
 const get=id=>document.getElementById('physio-import-'+id),file=get('file'),list=get('preview'),status=get('status'),save=get('save'),search=get('search'),prev=get('prev'),next=get('next'),count=get('count'),clear=get('clear'),selectPage=get('select-page');
 const selectionLimit='Limit wyboru: 100 ćwiczeń.';
 let beforeSelectionLimit='';
 function announceSelectionLimit(){
  if(status.textContent!==selectionLimit)beforeSelectionLimit=status.textContent;
  status.textContent=selectionLimit;
 }
 function clearSelectionLimit(){
  if(status.textContent===selectionLimit)status.textContent=beforeSelectionLimit;
 }
 let rows=[],visible=[],ticket=0,busy=false,page=0,matchingCount=0,pageCount=1;
 const pageSize=25;
 async function req(method='GET',exercise){
  const r=await fetch(root.dataset.api,{method,credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},body:exercise===undefined?undefined:JSON.stringify({exercise})});
  if(!r.ok)throw Error('HTTP '+r.status);return r.json();
 }
 function filtered(){const normalize=v=>v.normalize('NFD').toLocaleLowerCase('pl').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/\s+/gu,' ').trim();const q=normalize(search.value);return rows.filter(r=>normalize([r.exercise.title,r.exercise.bodyRegion,r.exercise.equipment].join(' ')).includes(q));}
 function render(){
  const matching=filtered(),pages=Math.max(1,Math.ceil(matching.length/pageSize));page=Math.max(0,Math.min(pages-1,page));
  list.replaceChildren();visible=[];matchingCount=matching.length;pageCount=pages;
  const selected=rows.filter(r=>r.selected&&!r.done).length;
  for(const row of matching.slice(page*pageSize,(page+1)*pageSize)){
   const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=row.selected;check.disabled=busy||row.done;
   check.addEventListener('change',()=>{
    const selectedBefore=rows.filter(r=>r.selected&&!r.done).length;
    if(check.checked&&!row.selected&&selectedBefore>=100){check.checked=false;announceSelectionLimit();return;}
    row.selected=check.checked;
    if(!row.selected)clearSelectionLimit();
    // Keep the current checkbox in the DOM so keyboard focus is not lost.
    updateSelection(rows.filter(r=>r.selected&&!r.done).length,matching.length,pages);
   });
   visible.push([row,check]);
   label.append(check,document.createTextNode(' '+row.exercise.title+' – '+row.exercise.bodyRegion+(row.done?' (zapisano)':'')));list.append(label);
  }
  updateSelection(selected,matching.length,pages);
  prev.disabled=busy||page===0;next.disabled=busy||page+1>=pages;selectPage.disabled=busy||!visible.some(([row])=>!row.done);search.disabled=busy;
 }
 function updateSelection(selected,matchingCount,pages){
  count.textContent='Zaznaczono: '+selected+' / 100 · wyniki: '+matchingCount+' · strona '+(page+1)+' / '+pages;
  save.disabled=busy||!selected;clear.disabled=busy||!selected;
 }
 file.addEventListener('change',async()=>{
  const current=++ticket;rows=[];page=0;search.value='';render();status.textContent='Wczytywanie…';
  try{const f=file.files[0];if(!f){status.textContent='';return;}if(f.size>10000000)throw Error('Limit 10 MB');
   const [data,existing]=await Promise.all([f.arrayBuffer().then(PhysioImport.decodeImportText),req()]);
   if(current!==ticket)return;
   const result=PhysioImport.prepareFile(data,f.name,existing);rows=result.items.map(exercise=>({exercise,selected:false,done:false}));
   status.textContent='Nowe: '+rows.length+'; odrzucone: '+result.rejected+'; prawdopodobne duplikaty pominięte: '+result.duplicates+'.';
   const diagnostic=PhysioImport.describeRejections(result.rejectionReasons);if(diagnostic)status.textContent+=' Przyczyny: '+diagnostic+'.';
   render();
  }catch(e){if(current===ticket){rows=[];render();status.textContent=e.message;}}
 });
 function updateSearch(){page=0;render();}
 search.addEventListener('input',updateSearch);
 search.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||busy||!search.value)return;
  e.preventDefault();search.value='';updateSearch();
 });
 function turnPage(button,opposite,offset){
  if(button.disabled)return;
  const moveFocus=document.activeElement===button;
  page+=offset;render();
  if(moveFocus&&button.disabled)opposite.focus();
 }
 prev.addEventListener('click',()=>turnPage(prev,next,-1));
 next.addEventListener('click',()=>turnPage(next,prev,1));
 function syncVisibleSelection(selected){
  for(const [row,check] of visible)check.checked=row.selected;
  updateSelection(selected,matchingCount,pageCount);
 }
 clear.addEventListener('click',()=>{
  if(busy)return;
  const moveFocus=document.activeElement===clear;
  for(const r of rows)r.selected=false;
  syncVisibleSelection(0);
  clearSelectionLimit();
  if(moveFocus)(selectPage.disabled?search:selectPage).focus();
 });
 selectPage.addEventListener('click',()=>{
  if(busy)return;
  let n=rows.filter(r=>r.selected&&!r.done).length;
  for(const [row] of visible){if(n>=100)break;if(!row.selected&&!row.done){row.selected=true;n++;}}
  syncVisibleSelection(n);
  if(n>=100&&visible.some(([row])=>!row.done&&!row.selected))announceSelectionLimit();
  else clearSelectionLimit();
 });
 save.addEventListener('click',async()=>{
  if(busy)return;const chosen=rows.filter(r=>r.selected&&!r.done);if(!chosen.length||chosen.length>100)return;
  if(!confirm('Zaimportować '+chosen.length+' ćwiczeń do prywatnego katalogu? Zweryfikuj instrukcje przed użyciem.'))return;
  const restoreSaveFocus=document.activeElement===save;
  busy=true;file.disabled=true;render();let done=0,skipped=0;
  try{
   const existing=await req(),seen=new Set(existing.map(PhysioImport.key));
   for(const row of chosen){const key=PhysioImport.key(row.exercise);if(seen.has(key)){row.selected=false;row.done=true;skipped++;continue;}await req('POST',row.exercise);seen.add(key);row.selected=false;row.done=true;done++;}
   status.textContent='Zapisano '+done+'; pominięto '+skipped+'. Odśwież katalog.';
  }catch(e){status.textContent='Potwierdzone zapisy: '+done+'; pominięte: '+skipped+'; przerwano. Przed ponowieniem sprawdź katalog. '+e.message;}
  finally{
   busy=false;file.disabled=false;render();
   if(restoreSaveFocus&&(document.activeElement===document.body||document.activeElement===save)){
    (save.disabled?search:save).focus();
   }
  }
 });
 render();
})();
