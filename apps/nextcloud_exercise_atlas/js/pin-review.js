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
  const sections=['reformer','ring2','pad-slider','bosu','brick','no','roller','stick','band','ring','big-ball','hantle'];
  f.section.onchange=()=>{
   const slug=sections[f.section.selectedIndex-1];
   source.hidden=f.board.value!=='pilates'||!slug;
   if(!source.hidden)source.href='https://www.pinterest.com/bp_tyt_dr/pilates/'+slug+'/';
  };
  function reset(){
   source.hidden=true;
   form.querySelector('a[data-preview]').removeAttribute('href');
   f.recent.replaceChildren(new Option('Wybierz pin',''));
   f.section.replaceChildren(new Option('Wybierz podgrupę',''),...groups[f.board.value].slice(1).map(s=>new Option(s,s)));
   f.pin.value=f.title.value=f.instructions.value=f.difficulty.value='';
   f.category.value=f.board.value==='functional-training'?'functional':'gymnastics';
   status.textContent='';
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
    f.recent.replaceChildren(new Option('Wybierz pin',''),...rows.map(r=>new Option(r.title||r.id,r.id)));
    status.textContent='Ostatnie piny w kanale: '+rows.length;
   }catch(e){status.textContent=e.message;}
   finally{f.refresh.disabled=f.board.disabled=false;}
  };
  f.recent.onchange=()=>{
   if(!f.recent.value)return;
   f.pin.value='https://www.pinterest.com/pin/'+f.recent.value+'/';
   f.title.value=f.instructions.value=f.section.value=f.difficulty.value='';
   const label=f.recent.selectedOptions[0].text;
   const match=groups[f.board.value].slice(1).find(s=>s.length>3&&label.toLowerCase().includes(s.toLowerCase()));
   if(match)f.section.value=match;
   f.section.onchange();
   form.querySelector('a[data-preview]').href=f.pin.value;
  };
  f.pin.oninput=()=>form.querySelector('a[data-preview]').removeAttribute('href');
  form.onsubmit=async e=>{
   e.preventDefault();
   const match=/^https:\/\/(?:www\.|pl\.)?pinterest\.com\/pin\/(\d{5,24})\/?(?:\?.*)?$/.exec(f.pin.value.trim());
   if(!match){status.textContent='Podaj pełny adres pinterest.com/pin/…';return;}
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
