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
   structure.pattern='FJ[0-9]{4}M?'
   add(group,'p','Wpisz wyniki po jednej lub obu stronach albo jeden wynik bez podziału na strony. Puste pole oznacza brak zapisu.')
   const left=field(group,'Lewa strona pacjenta',240)
   const right=field(group,'Prawa strona pacjenta',240)
   const central=field(group,'Wynik bez podziału na strony',240)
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
 globalThis.PatientNeurology={mount,collect}
})()
