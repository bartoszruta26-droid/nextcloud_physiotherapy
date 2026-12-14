(() => {
 'use strict';
 const root=document.getElementById('patient-app');if(!root)return;
 const api=root.dataset.api,form=document.getElementById('patient-form'),list=document.getElementById('patient-list'),status=document.getElementById('patient-status'),search=document.getElementById('patient-search'),prev=document.getElementById('patient-prev'),next=document.getElementById('patient-next');
 let rows=[],offset=0;
 const fields=['givenName','familyName','birthDate','phone','email'];
 async function req(path='',method='GET',data){const r=await fetch(api+path,{method,headers:{Accept:'application/json','Content-Type':'application/json',requesttoken:OC.requestToken},credentials:'same-origin',cache:'no-store',body:data===undefined?undefined:JSON.stringify(data)});if(!r.ok)throw new Error('Błąd HTTP '+r.status);return r.json();}
 function el(p,t,v=''){const e=document.createElement(t);e.textContent=v;p.append(e);return e;}
 function button(p,v,action){const b=el(p,'button',v);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await action();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});}
 function render(){list.replaceChildren();const term=search.value.toLocaleLowerCase();for(const r of rows){const name=r.givenName+' '+r.familyName;if(!name.toLocaleLowerCase().includes(term))continue;const a=el(list,'article');el(a,'h3',name);el(a,'p',r.archived?'Archiwalny':'Aktywny');if(!r.archived){button(a,'Edytuj',()=>{for(const k of [...fields,'id','revision'])form.elements[k].value=r[k]??'';form.elements.givenName.focus();});button(a,'Archiwizuj',async()=>{if(confirm('Archiwizować rekord?')){await req('/'+encodeURIComponent(r.id)+'/archive','POST',{revision:r.revision});form.reset();await load();}});}}}
 async function load(){rows=await req('?offset='+offset);prev.disabled=offset===0;next.disabled=rows.length<100;render();status.textContent='Załadowano rekordy: '+rows.length;}
 search.addEventListener('input',render);prev.addEventListener('click',()=>{offset=Math.max(0,offset-100);load().catch(e=>status.textContent=e.message);});next.addEventListener('click',()=>{offset+=100;load().catch(e=>status.textContent=e.message);});
 form.addEventListener('submit',async e=>{e.preventDefault();const submit=form.querySelector('button[type=submit]');submit.disabled=true;try{const id=form.elements.id.value,patient=Object.fromEntries(fields.map(k=>[k,form.elements[k].value]));await req(id?'/'+encodeURIComponent(id):'',id?'PUT':'POST',id?{patient,revision:Number(form.elements.revision.value)}:{patient});form.reset();await load();status.textContent='Zapisano.';}catch(e){status.textContent=e.message;}finally{submit.disabled=false;}});
 load().catch(e=>status.textContent=e.message);
})();