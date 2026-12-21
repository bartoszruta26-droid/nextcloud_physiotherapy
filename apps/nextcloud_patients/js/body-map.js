/* SPDX-License-Identifier: MIT */
(() => {
 'use strict'
 // Coordinates use the viewer's left half. Side always refers to the patient.
 const zones=[
  ['Głowa','M100 6 Q74 6 76 35 L82 52 94 60 100 60Z'],
  ['Szyja','M100 61 H89 L86 74 H100Z'],
  ['Bark','M85 75 L63 82 Q50 85 48 109 L66 114 75 94Z'],
  ['Ramię','M48 110 L66 115 56 160 36 154Z'],
  ['Łokieć','M36 155 L56 161 51 178 31 172Z'],
  ['Przedramię','M31 173 L51 179 32 224 17 219Z'],
  ['Nadgarstek','M17 220 L32 225 29 236 14 232Z'],
  ['Dłoń','M14 233 L29 237 31 256 26 254 18 273 6 266Z'],
  ['Klatka piersiowa','M100 75 H86 L76 95 67 115 72 146 H100Z','Górna część pleców'],
  ['Brzuch','M100 147 H72 L76 171 69 196 H100Z','Okolica lędźwiowa'],
  ['Biodro i miednica','M100 197 H69 L61 230 96 242 100 234Z','Okolica pośladkowa'],
  ['Udo','M61 231 L96 243 92 322 67 322Z'],
  ['Kolano','M67 323 H92 V349 H68Z'],
  ['Podudzie','M68 350 H92 Q97 376 85 428 H69 Q61 380 68 350Z'],
  ['Staw skokowy','M69 429 H85 V446 H68Z'],
  ['Stopa','M68 447 H85 L88 464 H51 V458Z']
 ]
  function add(tag,host,text=''){
   const node=document.createElement(tag)
   node.textContent=text
   host.appendChild(node)
   return node
  }
  function svg(tag,host,attrs){
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val)
   host.appendChild(node)
   return node
  }
 function regions(back){
  const result=[]
   for(const [front,d,rear] of zones)for(const mirrored of [false,true]){
    const left=mirrored!==Boolean(back)
    const name=(back && rear || front)+' · '+(back?'tył':'przód')
    const pl=left?'Lewa':'Prawa'
    const label=name+' · '+pl.toLowerCase()+' strona'
    result.push({name,label,pl,left,mirrored,d})
   }
   return result
 }
 const views2d=[regions(false),regions(true)]
 function outline(figure,{d,mirrored,label}){
    const path=svg('path',figure,{d,transform:mirrored?'translate(200 0) scale(-1 1)':'translate(0 0)'})
    svg('title',path,{}).textContent=label
    return path
 }
 const jointViews=new Map([
  ['Bark',['shoulder','acromioclavicular']],['Łokieć',['elbow']],
  ['Nadgarstek',['radiocarpal']],['Biodro i miednica',['hip','sacroiliac']],
  ['Okolica pośladkowa',['hip','sacroiliac']],['Kolano',['knee']],
  ['Staw skokowy',['ankle','subtalar']]
 ])
 function atlasLink(host,name,direction,caption='Otwórz widok kostny okolicy w atlasie 3D'){
  const structure=/^(FJ[0-9]{4}M?) · /.exec(name)?.[1]
  const joints=jointViews.get(name.split(' · ')[0])
  if(!structure&&(!joints||direction<0))return
  const base=document.querySelector?.('#care-links a[data-app="anatomy"]')
  if(!base)return
  let url
  try {url=new URL(base.href)} catch {return}
  if(url.origin!==location.origin || url.username || url.password)return
  const sides=direction===2?['left','right']:[direction===0?'left':'right']
  url.search=''
  url.hash=structure?'structure-'+structure:'joints='+sides.flatMap(side=>joints.map(key=>key+'-'+side)).join(',')
  const link=add('a',host,caption)
  link.href=url.href
  link.target='_blank'
  link.rel='noopener noreferrer'
 }
 function preview(parent,name,side,title,history){
  const directions=[['left','Lewa'],['right','Prawa'],['bilateral','Obustronnie']]
  const direction=directions.findIndex(pair=>pair.includes(side))
  const view=views2d.find(list=>list.some(area=>area.name===name))
  if(direction<0 || !view)return
  const panel=add('details',parent)
  panel.className='patient-body-map patient-map-preview'
  const caption=title+' · '+name+' · '+directions[direction][1].toLowerCase()
  add('summary',panel,'Mapa 2D · '+caption)
  // Allocate geometry only for records the user opens.
  panel.ontoggle=()=>{
   if(!panel.open)return
   panel.ontoggle=null
   const figure=svg('svg',panel,{viewBox:'0 0 200 470',role:'img','aria-label':caption})
   const selected=[]
   for(const area of view){
    const path=outline(figure,area)
    if(area.name===name && (direction===2 || area.left===(direction===0))){
     path.setAttribute('class','selected')
     selected.push(path)
    }
   }
   add('p',panel,'Zaznaczono okolicę orientacyjnie. Strona odnosi się do pacjenta.')
   atlasLink(panel,name,direction)
   if(!history)return
   const {points,max,unit}=history
   const select=add('select',panel)
   select.setAttribute('aria-label','Pomiar bólu na mapie 2D')
   points.forEach((point,i)=>{
    add('option',select,point.date+' · nr '+point.sequence+' · '+point.value+unit).value=String(i)
   })
   const output=add('output',panel)
   output.setAttribute('aria-live','polite')
   select.onchange=()=>{
    const point=points[select.value]
    const t=Number(point.value)/max
    for(const path of selected)path.style.fill='rgb('+[40+210*t,160-120*t,220-180*t].map(Math.round).join(',')+')'
    output.textContent=title+' '+point.value+unit+' · 0 niebieski, '+max+' czerwony'
    figure.setAttribute('aria-label',caption+' · '+point.date+' · nr '+point.sequence+' · '+point.value+unit)
   }
   select.value=String(points.length-1)
   select.onchange()
  }
 }
 const sideLabels={left:'lewa',right:'prawa',bilateral:'obustronnie',midline:'linia pośrodkowa',not_applicable:'nie dotyczy'}
 function downloadComparison(result,figures,selected,filter){
  if(!confirm('Raport zawiera informacje o zdrowiu, w tym opisy wpisane ręcznie. Zapisz plik wyłącznie w uprawnionym miejscu. Kontynuować?'))return
  const report=document.createElementNS('http://www.w3.org/2000/svg','svg')
  report.setAttribute('width','880')
  report.setAttribute('font-family','sans-serif')
  svg('rect',report,{width:'100%',height:'100%',fill:'white'})
  const text=(x,y,label,size=16,bold=false)=>{
   const node=svg('text',report,{x,y,'font-size':size,'font-weight':bold?'bold':'normal',fill:'#142839'})
   node.textContent=label
  }
  text(36,45,'Porównanie map ciała',27,true)
  text(36,80,selected.map((date,i)=>(i?'B':'A')+' · '+date).join('     ')+'     |     '+filter,18,true)
  text(36,111,'Schemat orientacyjny. Strony określono z perspektywy pacjenta.')
  text(210,150,'Przód',18,true)
  text(612,150,'Tył',18,true)
  Array.from(figures.querySelectorAll('svg')).forEach((view,i)=>{
   const copy=view.cloneNode(true)
   copy.setAttribute('x',String(130+i*400))
   copy.setAttribute('y','162')
   copy.setAttribute('width','210')
   copy.setAttribute('height','494')
   report.appendChild(copy)
  })
  let y=690
  for(const node of result.querySelectorAll('p,h4,li')){
   const heading=node.tagName==='H4'
   if(heading)y+=12
   const chars=Array.from((node.firstChild?.textContent||node.textContent).replace(/[\x00-\x1f]+/g,' '))
   while(chars.length){
    let n=Math.min(chars.length,78)
    if(chars.length>n){
     const space=chars.slice(0,n).lastIndexOf(' ')
     if(space>45)n=space+1
    }
    text(36,y,chars.splice(0,n).join(''),heading?18:15,heading)
    y+=23
   }
   y+=6
  }
  report.setAttribute('height',String(y+24))
  report.setAttribute('viewBox','0 0 880 '+(y+24))
  const blob=new Blob([new XMLSerializer().serializeToString(report)],{type:'image/svg+xml;charset=utf-8'})
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download='mapa-ciala.svg'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 function mapSeries(days){
  const groups=new Map()
  for(const date of Object.keys(days).sort()){
   for(const p of days[date]){
    const key=JSON.stringify([p.type,p.region,p.side,p.target?.region,p.target?.side,p.unit,p.series,p.quality])
    if(!groups.has(key))groups.set(key,{point:p,dates:new Map()})
    const byDate=groups.get(key).dates
    if(!byDate.has(date))byDate.set(date,[])
    byDate.get(date).push(p)
   }
  }
  return [...groups.values()]
 }
 function mapChange(a,b){
  if(!a||!b||!Number.isInteger(a.series)||a.series!==b.series||
   a.type!==b.type||a.unit!==b.unit||a.region!==b.region||a.side!==b.side)return null
  const values=[a.value,b.value]
  if(!values.every(v=>(typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))))return null
  return (Math.round(Number(b.value)*1e6)-Math.round(Number(a.value)*1e6))/1e6
 }
 function timeline(host,days,compare){
  const groups=mapSeries(days)
  if(!groups.length)return
  const panel=add('details',host)
  add('summary',panel,'Historia lokalizacji ze wszystkich dat')
  const select=add('select',add('label',panel,'Seria oznaczeń '))
  groups.forEach(({point:p,dates},i)=>{
   const target=p.target?' → '+p.target.region+' · '+(sideLabels[p.target.side]||p.target.side):''
   const caption=[p.type,p.region,sideLabels[p.side]||p.side,p.quality,p.unit].filter(Boolean).join(' · ')
   add('option',select,caption+target+' · dni '+dates.size+' · nr wpisu '+p.sequence).value=String(i)
  })
  const body=add('div',panel)
  function show(){
   body.replaceChildren()
   const {dates}=groups[Number(select.value)]
   const point=groups[Number(select.value)].point
   for(const area of [point,point.target]){
    if(!area)continue
    const direction=['left','right','bilateral'].indexOf(area.side)
    if(direction>=0)atlasLink(body,area.region,direction,area===point?'Okolica w atlasie 3D':'Cel w atlasie 3D')
   }
   const entries=[...dates]
   const chosen=new Map()
   const table=add('table',body)
   add('caption',table,'Pomiary i oznaczenia według daty')
   const header=add('tr',table)
   for(const name of ['Data','Wpis','Mapa','Zmiana'])add('th',header,name).scope='col'
   const cells=new Map()
   for(const [date,list] of entries){
    const row=add('tr',table)
    add('th',row,date).scope='row'
    const picker=add('select',add('td',row))
    picker.setAttribute('aria-label','Wpis z dnia '+date)
    if(list.length>1)add('option',picker,'Wybierz wpis').value=''
    list.forEach((p,i)=>{add('option',picker,'Nr '+p.sequence+(p.value==null?'':' · '+p.value+' '+p.unit)).value=String(i)})
    picker.value=list.length===1?'0':''
    if(list.length===1)chosen.set(date,list[0])
    const button=add('button',add('td',row),'Pokaż na mapie')
    button.type='button'
    button.onclick=()=>compare(baseline.value,date,list[0].type)
    cells.set(date,add('td',row,'—'))
    picker.onchange=()=>{
     if(picker.value==='')chosen.delete(date)
     else chosen.set(date,list[Number(picker.value)])
     update()
    }
   }
   const baseline=add('select',add('label',body,'Data odniesienia '))
   entries.forEach(([date])=>{add('option',baseline,date).value=date})
   baseline.value=entries[0][0]
   baseline.onchange=update
   const note=add('p',body)
   note.setAttribute('role','status')
   function update(){
    const base=chosen.get(baseline.value)
    const extent=entries.reduce((max,[date])=>Math.max(max,Math.abs(mapChange(base,chosen.get(date))??0)),0)
    for(const [date,cell] of cells){
     const delta=mapChange(base,chosen.get(date))
     cell.textContent=delta===null?'—':(delta>0?'+':'')+delta.toLocaleString('pl-PL',{maximumFractionDigits:6})+' '+base.unit
     if(extent && delta!==null){
      const bar=add('meter',cell)
      bar.min=-extent;bar.max=extent;bar.value=delta
      bar.setAttribute('aria-label','Zmiana '+date+' względem '+baseline.value)
     }
    }
    note.textContent=base?'Zmiana względem '+baseline.value+'. Kreska oznacza brak porównywalnego wyniku.':'Wybierz wpis dla daty odniesienia.'
   }
   update()
   add('p',body,entries[0][0]+' – '+entries[entries.length-1][0]+' · liczba wpisów '+entries.reduce((n,[,list])=>n+list.length,0))
   add('p',body,'Brak wpisu w danym dniu nie przesądza o ustąpieniu objawu.')
  }
  select.value='0'
  select.onchange=show
  panel.ontoggle=()=>{if(panel.open)show();else body.replaceChildren()}
 }
 function mapComparison(host,days){
  host.replaceChildren()
  const dates=Object.keys(days).sort()
  if(!dates.length){add('p',host,'Brak zapisanych oznaczeń i pomiarów bólu z lokalizacją.');return}
  function picker(label,values){
   const select=add('select',add('label',host,label+' '))
   for(const value of values)add('option',select,value).value=value
   select.onchange=draw
   return select
  }
  const first=picker('A',dates),second=picker('B',dates)
  first.value=dates[Math.max(0,dates.length-2)]
  second.value=dates[dates.length-1]
  const all='Wszystkie oznaczenia'
  const type=picker('Rodzaj',[all,...new Set(Object.values(days).flat().map(p=>p.type))])
  const result=add('div',host)
  function draw(){
   result.replaceChildren()
   const selected=[first.value,second.value]
   if(first.value===second.value)selected.pop()
   const points=selected.map(date=>days[date].filter(p=>type.value===all||p.type===type.value))
   add('p',result,selected.length===1?'Niebieski – oznaczenia z dnia '+first.value:
    'Niebieski – tylko A, pomarańczowy – tylko B, fioletowy – obie daty. Kolor oznacza obecność wpisu, nie nasilenie ani ustąpienie objawu.')
   const figures=add('div',result)
   figures.className='patient-body-map'
   const save=add('button',result,'Zapisz raport graficzny SVG')
   save.type='button'
   save.onclick=()=>downloadComparison(result,figures,selected,type.value)
   const plotted=new Set(),routes=new Set()
   if(points.some(list=>list.some(point=>point.target))){
    add('p',result,'Strzałka pokazuje zgłoszony kierunek między okolicami. Linia ciągła oznacza A, przerywana B. Nie przedstawia przebiegu nerwu.')
   }
   for(const [index,view] of views2d.entries()){
    const title=(index?'Tył':'Przód')+' · '+selected.join(' / ')
    const figure=svg('svg',figures,{viewBox:'0 0 200 470',role:'img','aria-label':title,width:180,height:423})
    svg('title',figure,{}).textContent=title
    const centers=new Map()
    for(const area of view){
     const path=outline(figure,area)
     if(typeof path.getBBox==='function'){
      const box=path.getBBox()
      const x=box.x+box.width/2
      if(box.width&&box.height)centers.set(area.name+'|'+(area.left?'left':'right'),[area.mirrored?200-x:x,box.y+box.height/2])
     }
     let mask=0
     points.forEach((list,i)=>{
      for(const point of list){
       if(point.region!==area.name||![area.left?'left':'right','bilateral'].includes(point.side))continue
       plotted.add(point);mask|=1<<i
      }
     })
     path.style.fill=['#e3e7ec','#1473b8','#d96b13','#8244ad'][mask]
     path.style.stroke='#475569'
     if(mask)svg('title',path,{}).textContent=area.label+' · '+['','A','B','A i B'][mask]
    }
    points.forEach((list,i)=>{
     for(const point of list){
      if(!point.target)continue
      const from=centers.get(point.region+'|'+point.side)
      const to=centers.get(point.target.region+'|'+point.target.side)
      if(!from||!to)continue
      const dx=to[0]-from[0],dy=to[1]-from[1]
      if(Math.hypot(dx,dy)<8)continue
      const group=svg('g',figure,{'pointer-events':'none'})
      svg('title',group,{}).textContent=(i?'B':'A')+' · nr '+point.sequence+' · '+point.region+' → '+point.target.region
      const line={x1:from[0],y1:from[1],x2:to[0],y2:to[1]}
      svg('line',group,{...line,stroke:'white','stroke-width':4})
      svg('line',group,{...line,stroke:'#142839','stroke-width':2,'stroke-dasharray':i?'4 3':'none'})
      svg('circle',group,{cx:from[0],cy:from[1],r:3,fill:'white',stroke:'#142839'})
      svg('polygon',group,{points:'0,0 -9,-4 -9,4',transform:'translate('+to.join(' ')+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')',fill:'#142839',stroke:'white','stroke-width':0.7})
      routes.add(point)
     }
    })
   }
   if(points.length===2){
    const pairs=new Map()
    points.forEach((list,index)=>{
     for(const point of list){
      if(!Number.isInteger(point.series)||point.value==null)continue
      if(!pairs.has(point.series))pairs.set(point.series,[[],[]])
      pairs.get(point.series)[index].push(point)
     }
    })
    if(pairs.size){
     add('h4',result,'Zmiana wyniku B względem A')
     add('p',result,'Porównanie wymaga zgodności skali, jednostki, okolicy, strony i metody oraz jednego pomiaru na dzień. Brak wyniku nie oznacza zera.')
     for(const [a,b] of pairs.values()){
      const point=a[0]||b[0]
      const label=point.type+' · '+point.region+' · '+(sideLabels[point.side]||point.side)
      if(a.length!==1||b.length!==1){
       add('p',result,label+' · liczba pomiarów A / B: '+a.length+' / '+b.length+' · bez obliczenia')
       continue
      }
      const delta=Math.round((Number(b[0].value)-Number(a[0].value))*1e6)/1e6
      if(!Number.isFinite(delta))continue
      add('p',result,label+' · nr '+a[0].sequence+' → nr '+b[0].sequence+' · '+delta.toLocaleString('pl-PL',{maximumFractionDigits:6,signDisplay:'exceptZero'})+' '+point.unit)
     }
    }
   }
   for(const [i,list] of points.entries()){
    add('h4',result,(i?'B':'A')+' · '+selected[i])
    if(!list.length)add('p',result,'Brak wpisów wybranego rodzaju.')
    const ul=add('ul',result)
    for(const p of list){
     const value=p.value==null?'':' '+p.value+' '+p.unit
     const quality=p.quality?' · '+p.quality:''
     const target=p.target?' → '+p.target.region+' · '+sideLabels[p.target.side]+(routes.has(p)?'':' (kierunek tylko w opisie)'):''
     const item=add('li',ul,'Nr '+p.sequence+' · '+p.type+value+' · '+p.region+' · '+(sideLabels[p.side]||p.side)+(plotted.has(p)?'':' · poza schematem')+quality+target)
     const links=add('div',item)
     const direction=side=>['left','right','bilateral'].indexOf(side)
     atlasLink(links,p.region,direction(p.side),p.target?'Początek w atlasie 3D':'Okolica w atlasie 3D')
     if(p.target)atlasLink(links,p.target.region,direction(p.target.side),' · Cel w atlasie 3D')
    }
   }
  }
  draw()
  timeline(host,days,(a,b,kind)=>{
   first.value=a;second.value=b;type.value=kind
   draw()
   first.focus?.()
  })
 }
 globalThis.PatientBodyPreview={
  compare:mapComparison,
  marker(parent,d){
   if(['Uraz','Blizna','Obrzęk','Punkt spustowy','Obszar terapii'].includes(d.markerType))preview(parent,d.markerRegion,d.markerSide,d.markerType)
  },
  history(parent,g){
   if(g.kind || !g.points?.length)return
   const nrs=g.metric==='NRS' && g.unit==='pkt'
   if(!nrs && !(g.metric==='VAS 100 mm' && g.unit==='mm'))return
   const max=nrs?10:100
   const pattern=nrs?/^(?:[0-9]|10)$/:/^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,6})?$/
   if(!g.points.every(p=>typeof p.value==='string' && pattern.test(p.value) && Number(p.value)<=max))return
   preview(parent,g.bodyRegion,g.side,nrs?'NRS':'VAS',{points:g.points,max,unit:nrs?'/10':' mm'})
  }
 }
 globalThis.PatientBodyMap=(parent,region,side,marker,changed)=>{
  const panel=add('details',parent)
  panel.className='patient-body-map'
  add('summary',panel,'Wybierz okolicę na mapie 2D')
  add('p',panel,'Schemat orientacyjny. Strony podano z perspektywy pacjenta. Wybierz obszar lub użyj listy.')
  const controls=add('div',panel)
  const figure=svg('svg',panel,{viewBox:'0 0 200 470','aria-hidden':'true'})
  const select=add('select',panel)
  select.setAttribute('aria-label','Okolica i strona ciała pacjenta')
  const message=add('p',panel)
  message.setAttribute('role','status')
  const apply=add('button',panel,'Zastosuj wybór')
  apply.type='button'
  const views=['Przód','Tył'].map((name,i)=>{
   const button=add('button',controls,name)
   button.type='button'
   button.onclick=()=>show(i)
   return button
  })
  const atlas=add('div',panel)
  let choices=[],pending
  function choose(key){
   const item=choices[key]
   atlas.replaceChildren()
   if(item)atlasLink(atlas,item.name,item.left?0:1)
   pending=item && {item,region:region.value,side:side.value}
   for(const c of choices)c.path.classList.toggle('selected',c===item)
   apply.disabled=!item
   message.textContent=item?item.label:''
   apply.textContent=region.value||side.value?'Zastąp okolicę i stronę':'Zastosuj wybór'
  }
  function show(back){
   views.forEach((v,i)=>v.setAttribute('aria-pressed',String(i===back)))
   figure.replaceChildren()
   select.replaceChildren()
   add('option',select,'Wybierz okolicę').value=''
   choices=[]
   for(const area of views2d[back]){
    const {name,label,pl,left}=area
    const path=outline(figure,area)
    const key=String(choices.length)
    choices.push({name,label,path,left,value:marker?pl:left?'left':'right'})
    add('option',select,label).value=key
    path.onclick=()=>{select.value=key;choose(key)}
   }
   select.value=''
   choose('')
  }
  select.onchange=()=>choose(select.value)
  apply.onclick=()=>{
   if(!pending)return
   const restoreFocus=document.activeElement===apply
   const focusChoice=()=>{
    if(restoreFocus && select.isConnected && (document.activeElement===apply || document.activeElement===document.body))select.focus()
   }
   if(region.value!==pending.region || side.value!==pending.side){
    show(Number(views[1].getAttribute('aria-pressed')==='true'))
    message.textContent='Pola zmieniły się. Zachowano bieżący wpis. Wybierz okolicę ponownie.'
    focusChoice()
    return
   }
   const {item}=pending
   region.value=item.name
   side.value=item.value
   pending=null
   apply.disabled=true
   changed()
   region.dispatchEvent(new Event('input',{bubbles:true}))
   side.dispatchEvent(new Event('change',{bubbles:true}))
   message.textContent='Wpisano do formularza: '+item.label
   focusChoice()
  }
  show(0)
 }
})()
