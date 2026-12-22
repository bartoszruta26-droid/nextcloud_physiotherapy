(() => {
 function init(){
  const form=document.getElementById('pin-review');
  if(!form)return;
  const f=form.elements, status=form.querySelector('output');
  const groups=JSON.parse(form.dataset.groups);
  const source=document.createElement('a');
  source.textContent='Otwórz sekcję Pilates';
  source.target='_blank';
  source.rel='noopener noreferrer';
  f.section.parentNode.after(source);
  const sections=['reformer','ring2','pad-slider','bosu','brick','no','roller','stick','band','ring','big-ball','hantle',null,null,'pilates-ball',null,'skrzynia'];
  f.section.onchange=()=>{
   const slug=sections[f.section.selectedIndex-1];
   source.hidden=f.board.value!=='pilates'||!slug;
   if(!source.hidden)source.href='https://www.pinterest.com/bp_tyt_dr/pilates/'+slug+'/';
  };
  const candidate=document.createElement('a');
  candidate.target='_blank';
  candidate.rel='noopener noreferrer';
  candidate.hidden=true;
  status.after(candidate);
  const matches=new Map();
  for(const row of window.AtlasPinCatalogue||[]){
   if(!/^\d{5,24}$/.test(row.possiblePinId||''))continue;
   matches.set(row.board+'/'+row.id,row.possiblePinId);
   matches.set(row.board+'/'+row.possiblePinId,row.id);
  }
  const records=new Map();
  function merge(rows){
   if(!Array.isArray(rows)||rows.length>20000)throw Error('Oczekiwano listy do 20 000 pinów.');
   const valid=rows.map(({board,id,title='',section=''})=>{
    if(!Object.hasOwn(groups,board)||typeof board!=='string'||typeof id!=='string'||
     !/^(?:[0-9]{5,24}|e1_[A-Za-z0-9_-]{20,128})$/.test(id)||typeof title!=='string'||
     (section!==''&&section!=='Sprzęt'&&!groups[board].slice(1).includes(section)))throw Error('Niepoprawny rekord archiwum.');
    return {board,id,title:title.slice(0,160),section};
   });
   for(const row of valid){
    const key=row.board+'/'+row.id;
    if(!records.has(key))records.set(key,row);
   }
  }
  function show(){
   candidate.hidden=true;
   const rows=[...records.values()].filter(r=>r.board===f.board.value);
   f.recent.replaceChildren(new Option('Wybierz pin',''),...rows.map(r=>new Option((r.section?r.section+' • ':'')+(r.title||r.id),r.id)));
   status.textContent='W grupie: '+rows.length+' • W katalogu: '+records.size;
  }
  merge(window.AtlasPinCatalogue||[]);
  f.archive.onchange=async()=>{
   const file=f.archive.files[0];
   if(!file)return;
   try{
    if(file.size>10000000)throw Error('Limit 10 MB');
    merge(JSON.parse(await file.text()));
    reset();
   }catch(error){status.textContent='Nie wczytano archiwum. '+error.message;}
   f.archive.value='';
  };
  function reset(){
   candidate.hidden=true;
   source.hidden=true;
   form.querySelector('a[data-preview]').removeAttribute('href');
   f.recent.replaceChildren(new Option('Wybierz pin',''));
   f.section.replaceChildren(new Option('Wybierz podgrupę',''),...groups[f.board.value].slice(1).map(s=>new Option(s,s)));
   f.pin.value=f.title.value=f.instructions.value=f.difficulty.value='';
   f.category.value=f.board.value==='functional-training'?'functional':'gymnastics';
   show();
  }
  f.board.onchange=reset;
  reset();
  async function send(action,data){
   const url=OC.generateUrl('/apps/nextcloud_exercise_atlas/api/v1/pins/'+action);
   const response=await fetch(url,{method:'POST',mode:'same-origin',cache:'no-store',
    headers:{requesttoken:OC.requestToken,'Content-Type':'application/json'},body:JSON.stringify(data)});
   if(response.status===409)throw Error('Ten pin jest już w atlasie. Zachowano poprzednią wersję.');
   if(!response.ok)throw Error(action==='refresh'?'Kanał niedostępny lub pusty. Wklej pełny adres pinu.':'Nie zapisano. Sprawdź dane i uprawnienia.');
   return response.json();
  }
  f.refresh.onclick=async()=>{
   f.refresh.disabled=f.board.disabled=true;
   status.textContent='Pobieranie…';
   try{
    const rows=await send('refresh',{board:f.board.value});
    merge(rows.map(row=>({...row,board:f.board.value})));
    show();
   }catch(e){status.textContent=e.message;}
   finally{f.refresh.disabled=f.board.disabled=false;}
  };
  f.recent.onchange=()=>{
   candidate.hidden=true;
   if(!f.recent.value)return;
   const possible=matches.get(f.board.value+'/'+f.recent.value);
   if(possible){
    candidate.href='https://www.pinterest.com/pin/'+possible+'/';
    candidate.textContent='Porównaj pin z taką samą miniaturą przed dodaniem';
    candidate.hidden=false;
   }
   f.pin.value='https://www.pinterest.com/pin/'+f.recent.value+'/';
   f.title.value=f.instructions.value=f.section.value=f.difficulty.value='';
   const label=f.recent.selectedOptions[0].text;
   const match=groups[f.board.value].slice(1).find(s=>s.length>3&&label.toLowerCase().includes(s.toLowerCase()));
   const row=records.get(f.board.value+'/'+f.recent.value);
   if(row?.section==='Sprzęt'){
    status.textContent='Materiał sprzętowy bez demonstracji ćwiczenia.';
    form.querySelector('a[data-preview]').href=f.pin.value;
    f.pin.value='';
    source.hidden=true;
    return;
   }
   status.textContent='';
   if(row?.section==='Do weryfikacji'){
    status.textContent='Sprawdź oryginał i wybierz właściwą podgrupę przed dodaniem.';
    f.section.value='';
    source.hidden=true;
    form.querySelector('a[data-preview]').href=f.pin.value;
    return;
   }
   if(row?.section)f.title.value=row.title;
   f.section.value=row?.section||match||'';
   f.section.onchange();
   form.querySelector('a[data-preview]').href=f.pin.value;
  };
  f.pin.oninput=()=>{candidate.hidden=true;form.querySelector('a[data-preview]').removeAttribute('href');};
  form.onsubmit=async e=>{
   e.preventDefault();
   const match=/^https:\/\/(?:www\.|pl\.)?pinterest\.com\/pin\/(\d{5,24}|e1_[A-Za-z0-9_-]{20,128})\/?(?:\?.*)?$/.exec(f.pin.value.trim());
   if(!match){status.textContent='Podaj pełny adres pinterest.com/pin/…';return;}
   const section=records.get(f.board.value+'/'+match[1])?.section;
   if(section==='Sprzęt'||f.section.value==='Do weryfikacji'){
    status.textContent='Wybierz ćwiczenie i właściwą podgrupę.';
    return;
   }
   const data={pin:match[1]};
   for(const key of ['board','section','title','category','difficulty','instructions'])data[key]=f[key].value;
   const fields=form.querySelector('fieldset');
   fields.disabled=true;
   try{
    await send('approve',data);
    status.textContent='Dodano do atlasu. Odśwież stronę, aby zobaczyć ćwiczenie.';
   }catch(error){status.textContent=error.message;}
   finally{fields.disabled=false;}
  };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
