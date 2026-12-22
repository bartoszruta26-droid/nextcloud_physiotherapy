(() => {
 'use strict'
 const categories={
  reflex:'Odruchy',sensation:'Czucie',coordination:'Koordynacja',
  peripheral_nerve:'Nerw obwodowy',dermatome:'Dermatom',myotome:'Miotom'
 }
 function add(parent,tag,text=''){
  const node=document.createElement(tag)
  node.textContent=text
  parent.appendChild(node)
  return node
 }
 function action(parent,label,fn){
  const button=add(parent,'button',label)
  button.type='button'
  button.onclick=fn
  return button
 }
 function field(parent,label,max,required=false){
  const input=add(add(parent,'label',label+' '),'input')
  input.maxLength=max
  input.required=required
  input.autocomplete='off'
  return input
 }
 let catalogue
 function directory(){
  if(!catalogue)catalogue=readDirectory().catch(error=>{catalogue=null;throw error})
  return catalogue
 }
 async function readDirectory(){
  const path=document.getElementById('patient-mesh')?.dataset.directory
  if(!path)throw Error()
  const url=new URL(path,location.href)
  if(url.origin!==location.origin||url.username||url.password)throw Error()
  const response=await fetch(url,{credentials:'same-origin',redirect:'error',cache:'no-store',
   headers:{Accept:'application/json',requesttoken:OC.requestToken}})
  if(!response.ok)throw Error()
  const {models}=await response.json()
  if(!Array.isArray(models)||!models.length)throw Error()
  return models.map(({id,label})=>{
   if(typeof id!=='string'||!/^FJ[0-9]{4}M?$/.test(id)||typeof label!=='string')throw Error()
   return {id,label,index:normalize(label+' '+id)}
  })
 }
 function normalize(value){
  return value.toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ł','l')
 }
 function picker(group,structure){
  if(!document.getElementById('patient-mesh')?.dataset.directory)return
  const panel=add(group,'details')
  add(panel,'summary','Wybierz model z atlasu')
  const query=field(panel,'Nazwa, grupa, FMA lub FJ',120)
  const status=add(panel,'p')
  status.setAttribute('role','status')
  const results=add(panel,'div')
  let models=[],offset=0
  const prev=action(panel,'Poprzednie modele',()=>{offset-=10;render()})
  const next=action(panel,'Następne modele',()=>{offset+=10;render()})
  function render(){
   const terms=normalize(query.value).split(/\s+/).filter(Boolean)
   const matches=models.filter(item=>terms.every(term=>item.index.includes(term)))
   results.replaceChildren()
   prev.disabled=offset===0
   next.disabled=offset+10>=matches.length
   status.textContent=matches.length?'Modele '+(offset+1)+'–'+Math.min(offset+10,matches.length)+' z '+matches.length:'Brak pasujących modeli.'
   for(const item of matches.slice(offset,offset+10)){
    const row=add(results,'div')
    action(row,item.label,()=>{
     structure.value=item.id
     structure.dispatchEvent(new Event('input',{bubbles:true}))
     panel.open=false
     structure.focus()
    })
    anatomy(row,item.id)
   }
  }
  query.oninput=()=>{offset=0;if(models.length)render()}
  query.onkeydown=event=>{if(event.key==='Enter')event.preventDefault()}
  panel.ontoggle=async()=>{
   if(!panel.open||models.length)return
   prev.disabled=next.disabled=true
   status.textContent='Pobieranie katalogu…'
   try{
    models=await directory()
    if(panel.isConnected)render()
   }catch{status.textContent='Katalog niedostępny. Otwórz ponownie lub wpisz kod ręcznie.'}
  }
 }
 function surfaceRows(observations,regions){
  const known=new Set(regions)
  const rows=[]
  for(const item of observations){
   for(const side of ['left','right','central']){
    const value=item[side]
    if(value==null||value==='')continue
    rows.push({item,side,value,mapped:side!=='central'&&known.has(item.region)})
   }
  }
  return rows
 }
 const sideNames={left:'Lewa',right:'Prawa',central:'Bez podziału'}
 function surfacePicker(host,regions,change){
  const select=add(add(host,'label','Okolica i strona pacjenta '),'select')
  add(select,'option','Wszystkie okolice').value=''
  const paths=new Map()
  const figures=add(host,'div')
  figures.className='neuro-figures'
  function selectZone(){
   for(const [key,zone] of paths){
    zone.path.setAttribute('stroke-width',key===select.value?'4':'1')
   }
   change(paths.get(select.value))
  }
  globalThis.PatientSurface.draw(figures,(path,region,side)=>{
   if(!regions.includes(region))return
   const key=side+':'+region
   const option=add(select,'option',region+' · '+sideNames[side])
   option.value=key
   paths.set(key,{region,side,path,option})
   path.onclick=()=>{select.value=key;selectZone()}
  })
  select.onchange=selectZone
  return {paths,select}
 }
 function chooseSurface(group,region,left,right,central){
  if(!globalThis.PatientSurface)return
  const panel=add(group,'details')
  add(panel,'summary','Wskaż okolicę badania na sylwetce')
  let ready=false
  panel.ontoggle=()=>{
   if(!panel.open||ready)return
   ready=true
   add(panel,'p','Wybór uzupełnia okolicę i przenosi kursor do wyniku strony. Nazwę nerwu lub segment wpisz w polu metody. Stronę określa pole wyniku.')
   let pending
   surfacePicker(panel,globalThis.PatientSurface.regions(),zone=>{
    pending=zone&&{...zone,original:region.value}
    apply.disabled=!zone
    message.textContent=zone?zone.region+' · '+sideNames[zone.side]:''
   })
   const message=add(panel,'p')
   message.setAttribute('role','status')
   const apply=action(panel,'Wpisz okolicę i przejdź do wyniku',()=>{
    if(!pending)return
    if(central.value.trim()||pending.original!==region.value||
      (region.value!==pending.region&&(left.value.trim()||right.value.trim()))){
     message.textContent='Sprawdź okolicę i wyniki. Możesz dodać osobną obserwację.'
     return
    }
    if(region.value&&region.value!==pending.region&&!confirm('Zastąpić wpisaną okolicę?'))return
    region.value=pending.region
    region.dispatchEvent(new Event('input',{bubbles:true}))
    panel.open=false
    const target=pending.side==='left'?left:right
    target.focus()
   })
   apply.disabled=true
  }
 }
 function surfaceExams(series){
  const exams=new Map()
  for(const {category,method,structure,region,points} of series){
   for(const {date,sequence,left,right,central} of points){
    const key=JSON.stringify([date,sequence])
    if(!exams.has(key))exams.set(key,{date,sequence,items:[]})
    exams.get(key).items.push({category,method,structure,region,left,right,central})
   }
  }
  return [...exams.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.sequence-b.sequence)
 }
 function coverage(a,b,regions,category,query){
  const zones=new Map()
  const outside=[[],[]]
  const terms=normalize(query).split(/\s+/).filter(Boolean)
  for(const [index,exam] of [a,b].entries()){
   for(const row of surfaceRows(exam.items,regions)){
    if(category&&row.item.category!==category)continue
    const name=normalize(title(row.item)+' '+(row.item.structure||''))
    if(!terms.every(term=>name.includes(term)))continue
    if(!row.mapped){outside[index].push(row);continue}
    const key=row.side+':'+row.item.region
    if(!zones.has(key))zones.set(key,[[],[]])
    zones.get(key)[index].push(row)
   }
  }
  return {zones,outside}
 }
 const coverageStyles=[
  ['Bez zapisu','currentColor'],['Tylko A','#995019'],['Tylko B','#1268a0'],['A i B','#624197']
 ]
 function paintCoverage(picker,zones){
  const counts=[0,0,0,0]
  for(const [key,zone] of picker.paths){
   const [a,b]=zones.get(key)||[[],[]]
   const mode=(a.length?1:0)+(b.length?2:0)
   counts[mode]++
   const [label,color]=coverageStyles[mode]
   zone.path.setAttribute('fill',color)
   zone.path.setAttribute('fill-opacity',mode?'0.9':'0.08')
   zone.option.textContent=zone.region+' · '+sideNames[zone.side]+' · '+label+' ('+a.length+' / '+b.length+')'
  }
  return counts
 }
 function showCoverage(host,data,selected,exams){
  host.replaceChildren()
  const structures=[]
  for(const [index,exam] of exams.entries()){
   add(host,'h4',(index?'B':'A')+' · '+exam.date+' · nr '+exam.sequence)
   const list=add(host,'ul')
   let count=0
   function result(row){
    const line=add(list,'li',title(row.item)+' · '+sideNames[row.side]+' · '+row.value+
     (row.mapped?'':' (poza schematem)'))
    anatomy(line,row.item.structure)
    structures.push(row.item.structure)
    count++
   }
   for(const [key,pair] of data.zones){
    if(!selected||key===selected)pair[index].forEach(result)
   }
   if(!selected||selected==='outside')data.outside[index].forEach(result)
   if(!count)add(list,'li','Brak zapisów dla tego wyboru.')
  }
  scene(host,structures)
 }
 function historySurface(parent,series){
  if(!globalThis.PatientSurface)return
  const exams=surfaceExams(series)
  if(exams.length<2)return
  const panel=add(parent,'details')
  add(panel,'summary','Nałóż lokalizacje z dwóch badań')
  let ready=false
  panel.ontoggle=()=>{
   if(!panel.open||ready)return
   ready=true
   add(panel,'p','Porównanie pokazuje obecność zapisu w okolicy po danej stronie. Wspólna lokalizacja może dotyczyć różnych prób. Brak zapisu nie oznacza ustąpienia objawu.')
   function choice(name,index){
    const box=add(add(panel,'label',name+' '),'select')
    for(const [i,exam] of exams.entries())add(box,'option',exam.date+' · nr '+exam.sequence).value=String(i)
    box.value=String(index)
    box.onchange=refresh
    return box
   }
   const first=choice('A',exams.length-2)
   const second=choice('B',exams.length-1)
   const category=add(add(panel,'label','Rodzaj badania '),'select')
   add(category,'option','Wszystkie').value=''
   for(const [key,label] of Object.entries(categories))add(category,'option',label).value=key
   category.onchange=refresh
   const query=field(panel,'Okolica, metoda lub FJ',120)
   query.oninput=refresh
   const regions=globalThis.PatientSurface.regions()
   const status=add(panel,'p')
   status.setAttribute('role','status')
   const map=add(panel,'div')
   const legend=add(map,'p')
   for(const [label,color] of coverageStyles.slice(1)){
    add(legend,'span','● ').style.color=color
    add(legend,'span',label+'  ')
   }
   const picker=surfacePicker(map,regions,refresh)
   const outside=add(picker.select,'option','Poza schematem')
   outside.value='outside'
   action(panel,'Zamień A i B',()=>{
    const previous=first.value
    first.value=second.value
    second.value=previous
    refresh()
   })
   action(panel,'Wyczyść filtry mapy',()=>{
    query.value=category.value=picker.select.value=''
    picker.select.onchange()
   })
   const results=add(panel,'div')
   function refresh(){
    const a=exams[Number(first.value)],b=exams[Number(second.value)]
    map.hidden=a===b
    if(a===b){
     results.replaceChildren()
     status.textContent='Wybierz dwa różne wpisy.'
     return
    }
    const data=coverage(a,b,regions,category.value,query.value)
    outside.textContent='Poza schematem · A / B ('+data.outside.map(rows=>rows.length).join(' / ')+')'
    const counts=paintCoverage(picker,data.zones)
    status.textContent=coverageStyles.map(([label],i)=>label+' · '+counts[i]).join(' | ')
    showCoverage(results,data,picker.select.value,[a,b])
   }
   refresh()
  }
 }
 function surfaceReview(parent,observations){
  if(!globalThis.PatientSurface)return
  const panel=add(parent,'details')
  add(panel,'summary','Mapa zapisanych obserwacji neurologicznych')
  let ready=false
  panel.ontoggle=()=>{
   if(!panel.open||ready)return
   ready=true
   add(panel,'p','Kolor wskazuje obecność wpisu. Schemat nie wyznacza granic unerwienia ani nasilenia objawów.')
   const regions=globalThis.PatientSurface.regions()
   const rows=surfaceRows(observations,regions)
   const kind=add(add(panel,'label','Rodzaj badania '),'select')
   add(kind,'option','Wszystkie').value=''
   for(const [key,name] of Object.entries(categories))add(kind,'option',name).value=key
   const picker=surfacePicker(panel,regions,refresh)
   const status=add(panel,'p')
   status.setAttribute('role','status')
   const results=add(panel,'div')
   function refresh(){
    const filtered=rows.filter(row=>!kind.value||row.item.category===kind.value)
    const selected=picker.paths.get(picker.select.value)
    for(const zone of picker.paths.values()){
     const count=filtered.filter(row=>row.mapped&&row.item.region===zone.region&&row.side===zone.side).length
     zone.path.setAttribute('fill',count?'#087e90':'currentColor')
     zone.path.setAttribute('fill-opacity',count?'0.85':'0.08')
     zone.option.textContent=zone.region+' · '+sideNames[zone.side]+' ('+count+')'
    }
    const visible=filtered.filter(row=>!selected||(row.mapped&&row.item.region===selected.region&&row.side===selected.side))
    status.textContent='Widoczne wyniki · '+visible.length+' z '+filtered.length+
     '. Poza schematem w tej kategorii · '+filtered.filter(row=>!row.mapped).length
    results.replaceChildren()
    const list=add(results,'ul')
    for(const row of visible){
     const line=add(list,'li',title(row.item)+' · '+sideNames[row.side]+' · '+row.value+(row.mapped?'':' (poza schematem)'))
     anatomy(line,row.item.structure)
    }
   }
   kind.onchange=refresh
   refresh()
  }
 }
 const forms=new WeakMap()
 function mount(box){
  const list=add(box,'div')
  const rows=new Map()
  forms.set(box,rows)
  const more=action(box,'Dodaj obserwację',()=>insert(true))
  function insert(focus){
   if(rows.size>=40)return
   const group=add(list,'fieldset')
   add(group,'legend','Obserwacja neurologiczna')
   const category=add(add(group,'label','Rodzaj badania '),'select')
   category.required=true
   add(category,'option','Wybierz rodzaj').value=''
   for(const [key,name] of Object.entries(categories))add(category,'option',name).value=key
   const region=field(group,'Okolica lub badana struktura',160,true)
   const method=field(group,'Metoda lub nazwa próby',160,true)
   const structure=field(group,'Identyfikator struktury FJ z atlasu (opcjonalnie)',16)
   picker(group,structure)
   structure.pattern='FJ[0-9]{4}M?'
   add(group,'p','Wpisz wyniki po jednej lub obu stronach albo jeden wynik bez podziału na strony. Puste pole oznacza brak zapisu.')
   const left=field(group,'Lewa strona pacjenta',240)
   const right=field(group,'Prawa strona pacjenta',240)
   const central=field(group,'Wynik bez podziału na strony',240)
   chooseSurface(group,region,left,right,central)
   const row={category,region,method,structure,left,right,central}
   rows.set(group,row)
   function validate(){
    const paired=Boolean(left.value.trim()||right.value.trim())
    central.setCustomValidity(paired&&central.value.trim()?'Wybierz jeden sposób zapisu wyniku.':'')
    left.setCustomValidity(!paired&&!central.value.trim()?'Uzupełnij co najmniej jeden wynik.':'')
    for(const input of [region,method])input.setCustomValidity(input.value.trim()?'':'Uzupełnij to pole.')
   }
   group.addEventListener('input',validate)
   validate()
   action(group,'Usuń obserwację',()=>{
    if(rows.size===1||!confirm('Usunąć tę obserwację z formularza?'))return
    rows.delete(group);group.remove();update();more.focus()
   }).dataset.removeObservation='1'
   update()
   if(focus)category.focus()
  }
  function update(){
   more.disabled=rows.size>=40
   for(const group of rows.keys())group.querySelector('[data-remove-observation]').disabled=rows.size===1
  }
  insert(false)
 }
 function collect(box){
  const observations=[],seen=new Set()
  for(const row of forms.get(box).values()){
   const value=Object.fromEntries(Object.entries(row).map(([k,input])=>[k,input.value.trim()]))
   const key=JSON.stringify([value.category,value.region,value.method,value.structure,Boolean(value.central)])
   if(seen.has(key))throw Error('Powtórzona obserwacja. Połącz strony w jednym wierszu lub doprecyzuj metodę.')
   seen.add(key);observations.push(value)
  }
  return {observations}
 }
 function anatomy(parent,id){
  if(!/^FJ[0-9]{4}M?$/.test(id))return
  const base=document.querySelector('#care-links a[data-app="anatomy"]')
  if(!base){add(parent,'span',' · '+id);return}
  const url=new URL(base.href,location.href)
  if(url.origin!==location.origin||url.username||url.password)return
  url.search='';url.hash='structure-'+id
  const link=add(parent,'a',' · Atlas 3D – '+id)
  link.href=url.href;link.target='_blank';link.rel='noopener noreferrer'
 }
 function title(item){
  return [categories[item.category],item.region,item.method].join(' · ')
 }
 function table(parent,heading,rows,central){
  const grid=add(parent,'table')
  add(grid,'caption',heading)
  const head=add(add(grid,'thead'),'tr')
  const columns=central?['Wynik']:['Lewa','Prawa']
  for(const name of ['Data i numer wpisu',...columns])add(head,'th',name).scope='col'
  const body=add(grid,'tbody')
  for(const row of rows){
   const tr=add(body,'tr')
   add(tr,'th',row.date+' · '+row.sequence).scope='row'
   for(const value of central?[row.central]:[row.left,row.right])add(tr,'td',value||'Brak zapisu')
  }
 }
 function scene(parent,values){
  const ids=[...new Set(values.filter(id=>typeof id==='string'&&/^FJ[0-9]{4}M?$/.test(id)))]
  if(!ids.length)return
  const base=document.querySelector('#care-links a[data-app="anatomy"]')
  if(!base)return
  const url=new URL(base.href,location.href)
  if(url.origin!==location.origin||url.username||url.password)return
  url.search=''
  for(let i=0;i<ids.length;i+=12){
   const part=ids.slice(i,i+12)
   url.hash=part.length===1?'structure-'+part[0]:'structures='+part.join(',')
   const link=add(add(parent,'p'),'a','Atlas 3D · modele '+(i+1)+'–'+(i+part.length)+' z '+ids.length)
   link.href=url.href
   link.target='_blank'
   link.rel='noopener noreferrer'
  }
 }
 function render(parent,entry){
  surfaceReview(parent,entry.details.observations)
  const ids=entry.details.observations.map(row=>row.structure).filter(Boolean)
  if(new Set(ids).size>1)scene(parent,ids)
  for(const item of entry.details.observations){
   const section=add(parent,'section')
   const header=add(section,'h4',title(item))
   anatomy(header,item.structure)
   table(section,'Wyniki badania',[{...item,date:entry.eventDate,sequence:entry.sequence}],Boolean(item.central))
  }
 }
 function indexExams(series){
  const exams=new Map()
  for(const group of series){
   for(const point of group.points){
    const key=JSON.stringify([point.date,point.sequence])
    if(!exams.has(key))exams.set(key,{key,date:point.date,sequence:point.sequence,rows:new Map()})
    const rows=exams.get(key).rows
    if(!rows.has(group))rows.set(group,[])
    rows.get(group).push(point)
   }
  }
  return [...exams.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.sequence-b.sequence)
 }
 function compareExams(before,after){
  const pairs=[]
  for(const group of new Set([...before.rows.keys(),...after.rows.keys()])){
   const first=before.rows.get(group)||[]
   const second=after.rows.get(group)||[]
   for(const side of ['left','right','central']){
    const values=points=>points.map(point=>point[side]).filter(value=>value!=null&&value!=='')
    const a=values(first),b=values(second)
    if(!a.length&&!b.length)continue
    const state=!a.length?'onlySecond':!b.length?'onlyFirst':
     a.length>1||b.length>1?'multiple':a[0]===b[0]?'same':'different'
    pairs.push({group,side,a,b,state})
   }
  }
  return pairs
 }
 const states={
  onlyFirst:'Zapis tylko w A',onlySecond:'Zapis tylko w B',multiple:'Wiele zapisów',
  same:'Identyczny tekst',different:'Różny tekst'
 }
 function comparisonTable(parent,pairs,a,b){
  const grid=add(parent,'table')
  add(grid,'caption','Porównanie opisów bez interpretacji klinicznej')
  const head=add(add(grid,'thead'),'tr')
  for(const label of ['Badanie','Strona','A · '+a,'B · '+b,'Porównanie'])add(head,'th',label).scope='col'
  const body=add(grid,'tbody')
  for(const pair of pairs){
   const row=add(body,'tr')
   const header=add(row,'th',title(pair.group))
   header.scope='row'
   anatomy(header,pair.group.structure)
   add(row,'td',({left:'Lewa',right:'Prawa',central:'Bez podziału'})[pair.side])
   for(const values of [pair.a,pair.b]){
    const cell=add(row,'td')
    for(const result of values)add(cell,'div',result)
    if(!values.length)cell.textContent='Brak zapisu'
   }
   add(row,'td',states[pair.state])
  }
 }
 function examReview(parent,series){
  const exams=indexExams(series)
  if(exams.length<2)return
  const panel=add(parent,'details')
  add(panel,'summary','Porównaj dwa wpisy neurologiczne')
  const label=exam=>exam.date+' · nr '+exam.sequence
  function select(name,index){
   const box=add(add(panel,'label',name+' '),'select')
   for(const [i,exam] of exams.entries())add(box,'option',label(exam)).value=String(i)
   box.value=String(index)
   return box
  }
  const first=select('Wpis A',exams.length-2)
  const second=select('Wpis B',exams.length-1)
  function filterBox(name,labels){
   const box=add(add(panel,'label',name+' '),'select')
   add(box,'option','Wszystkie').value=''
   for(const [key,value] of Object.entries(labels))add(box,'option',value).value=key
   box.onchange=refresh
   return box
  }
  const category=filterBox('Rodzaj badania',categories)
  const state=filterBox('Porównanie',states)
  const output=add(panel,'div')
  function refresh(){
   output.replaceChildren()
   if(!panel.open)return
   const a=exams[Number(first.value)],b=exams[Number(second.value)]
   if(a===b){add(output,'p','Wybierz dwa różne wpisy.');return}
   const pairs=compareExams(a,b).filter(pair=>
    (!category.value||pair.group.category===category.value)&&(!state.value||pair.state===state.value))
   if(!pairs.length){add(output,'p','Brak wyników dla tych filtrów.');return}
   const counts=Object.entries(states).map(([key,name])=>
    name+' · '+pairs.filter(pair=>pair.state===key).length)
   add(output,'p',counts.join(' | ')).setAttribute('role','status')
   scene(output,pairs.map(pair=>pair.group.structure))
   comparisonTable(output,pairs,label(a),label(b))
  }
  first.onchange=second.onchange=panel.ontoggle=refresh
 }
 function history(parent,data){
  parent.replaceChildren()
  if(data.complete!==true){add(parent,'p','Historia przekracza limit 1000 wpisów. Nie wyświetlono niepełnego zestawienia.');return}
  if(!data.series.length){add(parent,'p','Brak badań neurologicznych do porównania.');return}
  examReview(parent,data.series)
  historySurface(parent,data.series)
  const search=field(parent,'Filtruj według okolicy, metody, rodzaju badania lub FJ',120)
  const summary=add(parent,'div')
  const choice=add(add(parent,'label','Porównaj wyniki '),'select')
  function filter(){
   const terms=normalize(search.value).split(/\s+/).filter(Boolean)
   choice.replaceChildren()
   summary.replaceChildren()
   const structures=[]
  for(const [i,group] of data.series.entries()){
   const index=normalize(title(group)+' '+group.structure)
   if(!terms.every(term=>index.includes(term)))continue
   structures.push(group.structure)
   const mode=group.points[0].central?'bez podziału':'strony'
   add(choice,'option',title(group)+' · '+mode+' · liczba wpisów '+group.points.length+(group.structure?' · '+group.structure:'')).value=String(i)
  }
   choice.disabled=!choice.options.length
   output.replaceChildren()
   if(choice.disabled){add(summary,'p','Brak wyników dla filtra.');return}
   add(summary,'p','Liczba serii po filtrowaniu · '+choice.options.length)
   scene(summary,structures)
   choice.onchange()
  }
  search.oninput=filter
  const output=add(parent,'div')
  choice.onchange=()=>{
   output.replaceChildren()
   const item=data.series[Number(choice.value)]
   table(output,title(item),item.points,Boolean(item.points[0].central))
   anatomy(output,item.structure)
  }
  filter()
 }
 globalThis.PatientNeurology={mount,collect,render,history,scene}
})()
