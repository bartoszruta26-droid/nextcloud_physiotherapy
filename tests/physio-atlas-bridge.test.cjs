const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../js/atlas-bridge.js'),'utf8')
function start(api='/exercise'){
 const fields={},el={}
 const field=()=>({focus(){},replaceChildren(...list){this.options=list;this.selectedOptions=list.filter(x=>x.selected)}})
 for(const name of ['title','category','id','primaryMuscles','secondaryMuscles']) fields[name]=field()
 const form={elements:fields,reset(){},querySelector:()=>({disabled:false})}
 const origin='https://cloud.example'
 const nav={dataset:{api},querySelector:q=>el[q]??=q.startsWith('[data-atlas')?{href:origin+'/atlas'}:field()}
 const editor={}
 const env={URL,location:{origin,href:origin,hash:''},OC:{requestToken:'token'},confirm:()=>true,
  Option:class{constructor(text,value,def,selected){Object.assign(this,{text,value,selected})}},
  document:{getElementById:id=>({'physio-form':form,'physio-links':nav,'physio-editor':editor}[id]),createElement:()=>({append(...a){this.children=(this.children||[]).concat(a)}})}}
 vm.runInNewContext(src,env)
 return {env,fields,el,editor}
}
test('only editable records can populate a new unsaved exercise',async()=>{
 const {env,fields,el,editor}=start()
 const row={title:'Test',id:'original',category:'fitness',primaryMuscles:['soleus'],secondaryMuscles:['soleus','custom']}
 env.fetch=async()=>({ok:true,json:async()=>[row,{...row,editable:true}]})
 await el['[data-load]'].onclick()
 assert.equal(el.select.options.length,1)
 el.select.selectedIndex=0
 fields.id.value='existing'
 env.confirm=()=>false
 el['[data-copy]'].onclick()
 assert.equal(fields.id.value,'existing')
 env.confirm=()=>true
 el['[data-copy]'].onclick()
 assert.equal(fields.id.value,'')
 assert.equal(editor.open,true)
 const result={}
 env.PhysioAtlas.collect(result)
 assert.deepEqual(JSON.parse(JSON.stringify(result)),{primaryMuscles:['soleus'],secondaryMuscles:['custom']})
})
test('links pass only the anatomical filter',()=>{
 const {env}=start('')
 const lines=[]
 env.PhysioAtlas.links({append:l=>lines.push(l)},{title:'private',primaryMuscles:['biceps-brachii']})
 assert.equal(lines.length,1)
 assert.equal(lines[0].children[3].href,'https://cloud.example/atlas?muscle=biceps-brachii')
 assert.equal(lines[0].children[1].href,'https://cloud.example/atlas?q=Biceps+brachii')
})
test('never send request token to another origin',async()=>{
 const {env,el}=start('https://outside.example')
 let called=false
 env.fetch=()=>{called=true}
 await el['[data-load]'].onclick()
 assert.equal(called,false)
 assert.equal(el['[data-copy]'].hidden,true)
})
