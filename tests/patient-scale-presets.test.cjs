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
  document:{getElementById:id=>id==='scale-presets'?panel:box,createElement:()=>({setAttribute(){}})},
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
