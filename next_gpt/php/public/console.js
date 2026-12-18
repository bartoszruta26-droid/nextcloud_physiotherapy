'use strict';
const el=id=>document.getElementById(id);
const show=v=>{el('result').textContent=JSON.stringify(v,null,2);};
async function call(action,data,multipart=false){
 const headers={Authorization:'Bearer '+el('token').value};
 if(!multipart)headers['Content-Type']='application/json';
 const response=await fetch('index.php?action='+encodeURIComponent(action),{method:'POST',headers,body:multipart?data:JSON.stringify(data),cache:'no-store'});
 const result=await response.json();if(!response.ok)throw Error(result.error||'Błąd API');return result;
}
const scope=()=>el('scope').value;
async function browse(){
 const current=el('path').value.replace(/\/$/,'');
 const result=await call('browse',{scope:scope(),path:current});
 const tbody=el('entries');tbody.replaceChildren();
 for(const entry of result.entries){
 const row=tbody.insertRow();const cell=row.insertCell();
 const button=document.createElement('button');button.textContent=entry.name;
 button.onclick=()=>run(async()=>{const next=[current,entry.name].filter(Boolean).join('/');if(entry.directory){el('path').value=next;await browse();}else show(await call('metadata',{scope:scope(),path:next}));});
 cell.append(button);row.insertCell().textContent=entry.size??'';row.insertCell().textContent=entry.directory?'Katalog':entry.mime??'';
 }
}
async function run(fn){try{await fn();}catch(e){show({error:e.message});}}
el('browse').onclick=()=>run(browse);
el('up').onclick=()=>run(async()=>{el('path').value=el('path').value.split('/').slice(0,-1).join('/');await browse();});
el('publish').onclick=()=>run(async()=>show(await call('publishText',{scope:scope(),atlas:el('atlas').value,name:el('name').value,text:el('text').value})));
el('upload').onclick=()=>run(async()=>{const file=el('file').files[0];if(!file)throw Error('Wybierz plik');const data=new FormData();data.append('file',file);data.append('scope',scope());data.append('atlas',el('atlas').value);data.append('name',el('name').value||file.name);show(await call('upload',data,true));});
el('history').onclick=()=>run(async()=>show(await call('history',{})));
