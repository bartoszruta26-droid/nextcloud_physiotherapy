(() => {
 'use strict'
 const panel=document.getElementById('physio-file-registry')
 if(!panel)return
 const moduleBox=panel.querySelector('select')
 const status=panel.querySelector('output')
 const list=panel.querySelector('ul')
 const next=panel.querySelector('[data-next]')
 const input=panel.querySelector('input')
 let cursor=''
 function action(row,label,fn){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label
  button.onclick=fn
  row.append(button)
 }
 function render(item){
  const row=document.createElement('li')
  row.textContent='#'+item.id+' · '
  if(item.status==='available'){
   const link=document.createElement('a')
   link.href=OC.generateUrl('/f/'+item.id)
   link.textContent=item.name
   const flags=[]
   if(item.locationChanged)flags.push('inna ścieżka')
   if(item.versionChanged)flags.push('inny znacznik wersji')
   row.append(link,' · '+(flags.join(', ')||'zgodna ścieżka i wersja')+' ')
   if(flags.length)action(row,'Przyjmij aktualny stan',()=>run('remember',item.id))
  }else row.append('Niedostępny lub brak dostępu ')
  action(row,'Usuń odnośnik',()=>run('forget',item.id))
  list.append(row)
 }
 let current
 async function run(operation='list',id='',after=''){
  if(current)return
  const controller=new AbortController()
  current=controller
  const module=moduleBox.value
  const controls=panel.querySelector('fieldset')
  controls.disabled=true
  next.hidden=true
  if(!after)list.replaceChildren()
  status.textContent='Pobieranie…'
  async function request(operation){
   const response=await fetch(OC.generateUrl('/apps/nextcloud_physiotherapy/api/v1/files/registry'),{
    method:'POST',mode:'same-origin',redirect:'error',signal:controller.signal,
    headers:{requesttoken:OC.requestToken,'Content-Type':'application/json'},
    body:JSON.stringify({module,operation,id,after})
   })
   if(!response.ok)throw Error()
   return response.json()
  }
  try{
   if(operation!=='list')await request(operation)
   const page=await request('list')
   if(current!==controller)return
   if(page.apiVersion!==1||!Array.isArray(page.items))throw Error()
   page.items.forEach(render)
   cursor=page.next
   next.hidden=!cursor
   input.value=''
   status.textContent='Wyświetlono odnośników: '+list.children.length
  }catch{
   if(current!==controller)return
   list.replaceChildren()
   status.textContent='Nie można potwierdzić stanu rejestru. Odśwież listę i sprawdź dostęp do pliku.'
  }finally{
   if(current===controller){current=null;controls.disabled=false}
  }
 }
 function clear(){
  current?.abort()
  current=null
  panel.querySelector('fieldset').disabled=false
  list.replaceChildren()
  next.hidden=true
  input.value=status.textContent=cursor=''
 }
 panel.ontoggle=()=>panel.open?run():clear()
 window.addEventListener('pagehide',()=>{clear();panel.open=false})
 moduleBox.onchange=()=>{clear();run()}
 next.onclick=()=>run('list','',cursor)
 panel.querySelector('[data-refresh]').onclick=()=>run()
 panel.querySelector('[data-add]').onclick=()=>{
  if(!/^[1-9][0-9]{0,18}$/.test(input.value)){status.textContent='Podaj dodatni identyfikator pliku.';return}
  run('remember',input.value)
 }
})()
