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
  document:{getElementById:id=>id==='scale-presets'?panel:box,createElement:()=>({value:'',dataset:{},children:[],append(n){this.children.push(n)},replaceChildren(){this.children=[]},focus(){},setAttribute(){}})},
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
