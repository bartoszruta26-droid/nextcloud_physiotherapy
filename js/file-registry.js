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
})()
