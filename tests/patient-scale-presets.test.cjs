const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const root=__dirname+'/../apps/nextcloud_patients/'
const php=fs.readFileSync(root+'lib/Service/MedicalEntryData.php','utf8')
const presets=Object.fromEntries([...php.matchAll(/'([^']+)'=>\['version'=>'([^']+)','max'=>(\d+),'step'=>(\d+)/g)].map(([,name,version,max,step])=>[name,{version,max:+max,step:+step}]))
function form(){
 const fields={},buttons=[]
 let refresh
 const panel={dataset:{presets:JSON.stringify(presets)},append(...nodes){buttons.push(...nodes)},replaceChildren(){buttons.length=0}}
 const box={querySelector:s=>fields[s.split('"')[1]]}
 for(const key of ['instrument','instrumentVersion','score','minimum','maximum','method','context'])
  fields[key]={value:'',validity:{},focus(){},removeAttribute(k){delete this[k]}}
 vm.runInNewContext(fs.readFileSync(root+'js/scale-presets.js','utf8'),{
  document:{getElementById:id=>id==='scale-presets'?panel:box,createElement:()=>({value:'',dataset:{},children:[],append(n){this.children.push(n)},replaceChildren(){this.children=[]},focus(){},setAttribute(){},setCustomValidity(message){this.error=message}})},
  MutationObserver:class{constructor(fn){refresh=fn}observe(){}}
 })
 return {fields,buttons,refresh,panel}
}
test('four server presets provide consistent limits without defaulting the score',()=>{
 const {buttons,fields:f}=form()
 assert.equal(Object.keys(presets).length,4)
 for(const [i,max] of [100,56,28,42].entries()){
  buttons[i].onclick()
  assert.equal(f.score.max,String(max))
  assert.equal(f.score.step,i?'1':'5')
  assert.equal(f.score.value,'')
  assert.equal(f.maximum.value,f.score.max)
  assert(f.instrumentVersion.readOnly)
 }
})
test('preserve zero, context and custom drafts when switching',()=>{
 const {buttons,fields:f}=form()
 f.context.value='A'
 buttons[0].onclick()
 f.score.value='0'
 buttons[1].onclick()
 buttons[4].onclick()
 assert.equal(f.instrument.value,'Barthel Index')
 f.score.value=''
 buttons[4].onclick()
 assert.equal(f.instrument.value,'')
 assert.equal(f.score.type,'text')
 f.method.value='custom'
 buttons[2].onclick()
 assert.equal(f.method.value,'custom')
 assert.equal(f.context.value,'A')
})
test('remove controls when leaving scale entry',()=>{
 const {buttons,fields,refresh,panel}=form()
 delete fields.score
 refresh()
 assert(panel.hidden)
 assert.equal(buttons.length,0)
})
test('Berg requires all 14 ratings, preserves zero and clears stale totals',()=>{
 const {buttons,fields:f}=form()
 let saved
 f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
 buttons[6].onclick()
 const ratings=buttons[7].children.slice(1).map(label=>label.children[0])
 assert.equal(ratings.length,14)
 assert(ratings.every(r=>r.required))
 const set=(input,v)=>{input.value=v;input.onchange()}
 ratings.slice(0,13).forEach(r=>set(r,'0'))
 assert.equal(f.score.value,'')
 buttons[0].onclick()
 assert.equal(f.instrument.value,'Berg Balance Scale')
 set(ratings[13],'0')
 assert.equal(f.score.value,'0')
 assert.equal(saved.value,Array(14).fill('0').join(','))
 ratings.forEach(r=>set(r,'4'))
 assert.equal(f.score.value,'56')
 set(ratings[1],'1')
 assert.equal(f.score.value,'53')
 set(ratings[0],'')
 assert.equal(f.score.value,'')
 assert.equal(saved.value,'')
 ratings.forEach(r=>set(r,''))
 buttons[4].onclick()
 assert.equal(saved,null)
 assert.equal(f.score.readOnly,false)
})
test('Berg calculator preserves existing manual score',()=>{
 const {buttons,fields:f}=form()
 buttons[1].onclick()
 f.score.value='0'
 buttons[6].onclick()
 assert.equal(f.score.value,'0')
 assert(buttons[7].hidden)
})
test('Barthel enforces activity limits, retains partial work and separates zero from missing',()=>{
 const {buttons,fields:f}=form()
 let saved
 f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
 buttons[8].onclick()
 const inputs=buttons[7].children.slice(1).map(label=>label.children[0])
 assert.equal(inputs.length,10)
 const limits=[10,5,5,10,10,10,10,15,15,10]
 const set=(input,v)=>{input.value=String(v);input.onchange()}
 inputs.forEach((input,i)=>{
  assert.deepEqual(input.children.map(o=>o.value),['','0','5','10','15'].slice(0,2+limits[i]/5))
  set(input,0)
 })
 assert.equal(f.score.value,'0')
 assert.equal(saved.dataset.detail,'barthelItems')
 inputs.forEach((input,i)=>set(input,limits[i]))
 assert.equal(f.score.value,'100')
 assert.equal(saved.value,limits.join(','))
 set(inputs[1],10)
 assert.equal(saved.value,'')
 set(inputs[1],'')
 buttons[6].onclick()
 assert.equal(f.score.value,'')
 assert.equal(f.instrument.value,'Barthel Index')
 set(inputs[1],0)
 assert.equal(f.score.value,'95')
 inputs.forEach(input=>set(input,''))
 buttons[6].onclick()
 assert.equal(saved.dataset.detail,'bergItems')
})
test('Tinetti shows independent subtotals and never treats missing scores as zero',()=>{
 const {buttons,fields:f}=form()
 let saved
 f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
 buttons.find(b=>b.textContent==='Tinetti · równowaga i chód').onclick()
 const inputs=buttons[7].children.slice(1).map(label=>label.children[0])
 const limits=[1,2,2,2,2,2,1,1,1,2,1,1,1,1,1,1,1,2,2,1]
 assert.equal(inputs.length,20)
 const set=(i,v)=>{inputs[i].value=String(v);inputs[i].onchange()}
 limits.slice(0,10).forEach((v,i)=>set(i,v))
 assert.match(buttons[5].textContent,/Równowaga 16\/16 · Chód —\/12/)
 assert.equal(f.score.value,'')
 limits.slice(10).forEach((v,i)=>set(i+10,v))
 assert.equal(saved.dataset.detail,'tinettiItems')
 assert.equal(saved.value,limits.join(','))
 assert.equal(f.score.value,'28')
 set(0,2)
 assert.equal(saved.value,'')
 set(0,'')
 assert.match(buttons[5].textContent,/Równowaga —\/16 · Chód 12\/12/)
 buttons[8].onclick()
 assert.equal(f.instrument.value,'Tinetti')
 inputs.forEach((input,i)=>set(i,0))
 assert.equal(f.score.value,'0')
 assert.match(buttons[5].textContent,/Równowaga 0\/16 · Chód 0\/12/)
})

test('NIHSS requires all numeric components and preserves incomplete work',()=>{
 const {buttons,fields:f}=form()
 let saved
 f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
 buttons.find(b=>b.textContent==='NIHSS · oblicz z 15 ocen').onclick()
 const inputs=buttons[7].children.slice(2).map(label=>label.children[0])
 const limits=[3,2,2,2,3,3,4,4,4,4,2,2,3,2,2]
 assert.equal(inputs.length,15)
 const set=(i,v)=>{inputs[i].value=String(v);inputs[i].onchange()}
 limits.forEach((v,i)=>set(i,v))
 assert.equal(saved.dataset.detail,'nihssItems')
 assert.equal(saved.value,limits.join(','))
 assert.equal(f.score.value,'42')
 set(13,'UN')
 assert.equal(saved.value,'')
 set(13,'')
 assert.equal(f.score.value,'')
 buttons[6].onclick()
 assert.equal(f.instrument.value,'NIHSS')
 inputs.forEach((input,i)=>set(i,0))
 assert.equal(f.score.value,'0')
 set(1,3)
 assert.equal(f.score.value,'')
})

test('ODI distinguishes missing, skipped and zero and updates the denominator',()=>{
 const {buttons,fields:f}=form()
 let saved
 f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
 buttons.find(b=>b.textContent?.startsWith('ODI')).onclick()
 const inputs=buttons[7].children.slice(1).map(label=>label.children[0])
 const set=(i,v)=>{inputs[i].value=String(v);inputs[i].onchange()}
 assert.equal(inputs.length,10)
 inputs.forEach((input,i)=>set(i,0))
 assert.equal(f.score.value,'0')
 assert.equal(f.maximum.value,'50')
 ;[5,5,5,1].forEach((v,i)=>set(i,v))
 assert.match(buttons[5].textContent,/32%/)
 set(9,'')
 assert.equal(f.score.value,'')
 set(9,'X')
 assert.equal(f.maximum.value,'45')
 assert.equal(saved.value,'5,5,5,1,0,0,0,0,0,X')
 assert.match(buttons[5].textContent,/35,56%/)
 set(8,'X')
 assert(inputs[8].error)
 assert.equal(saved.value,'')
 assert.equal(f.score.value,'')
 set(8,0)
 assert.equal(inputs[9].error,'')
 inputs.forEach((input,i)=>set(i,5))
 assert.equal(f.score.value,'50')
 assert.match(buttons[5].textContent,/100%/)
})

for(const [name,n,min,rounded] of [['DASH',30,27,'0.93'],['QuickDASH',11,10,'2.5']]){
 test(name+' enforces missing limits, rounding and item range',()=>{
  const {buttons,fields:f}=form()
  let saved
  f.score.parentElement={append(n){saved=n},querySelector(){return {remove(){saved=null}}}}
  buttons.find(b=>b.textContent?.startsWith(name)).onclick()
  const inputs=buttons[7].children.slice(1).map(label=>label.children[0])
  const set=(i,v)=>{inputs[i].value=String(v);inputs[i].onchange()}
  assert.equal(inputs.length,n)
  assert.equal(f.instrument.value,name)
  assert.equal(f.score.value,'')
  inputs.forEach((v,i)=>set(i,1))
  assert.equal(f.score.value,'0')
  set(0,2)
  set(n-1,'')
  assert.equal(f.score.value,'')
  for(let i=min;i<n;i++)set(i,'X')
  assert.equal(f.score.value,rounded)
  assert.equal(saved.value.split(',').length,n)
  set(min-1,'X')
  assert(inputs[min-1].error)
  assert.equal(saved.value,'')
  buttons[6].onclick()
  assert.equal(f.instrument.value,name)
  inputs.forEach((v,i)=>set(i,5))
  assert.equal(f.score.value,'100')
  assert.equal(inputs[min-1].error,'')
  set(0,0)
  assert.equal(f.score.value,'')
 })
}
