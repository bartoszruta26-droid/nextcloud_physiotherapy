const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../js/atlas-bridge.js'),'utf8')
function start(api='/exercise',structures=null,initial={}){
 const fields={},el={}
 if(structures)fields.structures=structures
 const field=()=>({focus(){},replaceChildren(...list){this.options=list;this.selectedOptions=list.filter(x=>x.selected)}})
 for(const name of ['title','category','id','primaryMuscles','secondaryMuscles']) fields[name]=field()
 const form={elements:fields,reset(){},querySelector:()=>({disabled:false})}
 const origin='https://cloud.example'
 const nav={dataset:{api},querySelector:q=>el[q]??=q.startsWith('[data-atlas')?{href:origin+'/atlas'}:field()}
 const editor={}
 const env={URL,location:{origin,href:origin,hash:''},OC:{requestToken:'token'},confirm:()=>true,
  Option:class{constructor(text,value,def,selected){Object.assign(this,{text,value,selected})}},
  document:{getElementById:id=>({'physio-form':form,'physio-links':nav,'physio-editor':editor}[id]),createElement:()=>({append(...a){this.children=(this.children||[]).concat(a)}})}}
 Object.assign(env,initial)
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
test('plan picker accepts only the opened atlas and filters both muscle roles',()=>{
 const {env}=start('')
 const child={},button={},select={value:'',add(){},focus(){}},output={}
 const panel={querySelector:q=>({'#physio-pick-model':button,select,output}[q]),scrollIntoView(){}}
 env.document.getElementById=()=>panel
 let receive,changes=0
 env.window={open:()=>child,addEventListener:(event,fn)=>{receive=fn}}
 const filter=env.PhysioAtlas.planPicker(()=>changes++)
 const rows=[{primaryMuscles:['soleus']},{secondaryMuscles:['soleus']},{title:'soleus'}]
 assert.equal(filter(rows).length,3)
 button.onclick()
 const message={origin:env.location.origin,source:child,data:{type:'physio-select-muscle',muscle:'soleus'}}
 receive({...message,source:{}})
 receive({...message,origin:'https://outside.example'})
 receive({...message,data:{...message.data,muscle:'unknown'}})
 assert.equal(changes,0)
 receive(message)
 assert.equal(changes,1)
 assert.equal(select.value,'soleus')
 assert.deepEqual(filter(rows),rows.slice(0,2))
 receive({...message,data:{...message.data,muscle:'soleus,biceps-brachii,soleus'}})
 assert.equal(select.value,'soleus,biceps-brachii')
 const both=[...rows,{secondaryMuscles:['biceps-brachii']},{primaryMuscles:['soleus','biceps-brachii']}]
 assert.deepEqual(filter(both),[both[0],both[1],both[3],both[4]])
 receive({...message,data:{...message.data,muscle:'soleus,unknown'}})
 assert.equal(select.value,'soleus,biceps-brachii')
 select.value=''
 assert.equal(filter(rows).length,3)
})
test('structure selection survives editing and links carry only model IDs or a structure slug',()=>{
 const structures={options:[{value:'knee-left',textContent:'Kolano',dataset:{models:'FJ3259,FJ3282,FJ3275'}}],
  get selectedOptions(){return this.options.filter(o=>o.selected)}}
 const {env}=start('',structures)
 const api=env.PhysioAtlas
 api.fill({structures:['knee-left']})
 const row={title:'private'}
 api.collect(row)
 assert.deepEqual([...row.structures],['knee-left'])
 const lines=[]
 api.links({append:l=>lines.push(l)},row)
 assert.equal(lines[0].children[1].href,'https://cloud.example/atlas#structures=FJ3259,FJ3282,FJ3275')
 assert.equal(lines[0].children[3].href,'https://cloud.example/atlas?structure=knee-left')
 api.fill({})
 api.collect(row)
 assert.equal(row.structures.length,0)
})
test('plan filters combine sided structures with muscles and deduplicate model IDs',()=>{
 const {env}=start('',{options:['left','right'].map((value,i)=>({value,textContent:value,dataset:{models:'FJ3259,FJ328'+i}}))})
 const joints={options:[],add(o){this.options.push(o)},get selectedOptions(){return this.options.filter(o=>o.selected)}}
 const clear={},preview={removeAttribute(){delete this.href}},select={value:'',add(){}}
 const controls={select,output:{},'[data-plan-structures]':joints,'[data-clear-structures]':clear,'[data-view-structures]':preview}
 env.document.getElementById=()=>({querySelector:q=>controls[q]})
 const filter=env.PhysioAtlas.planPicker(()=>{})
 const rows=[{structures:['left']},{structures:['right'],secondaryMuscles:['soleus']},{primaryMuscles:['soleus']}]
 joints.options[0].selected=true
 assert.deepEqual(filter(rows),rows.slice(0,1))
 select.value='soleus'
 assert.equal(filter(rows).length,0)
 joints.options[1].selected=true
 assert.deepEqual(filter(rows),[rows[1]])
 assert.equal(preview.href,'https://cloud.example/atlas#structures=FJ3259,FJ3280,FJ3281')
 clear.onclick()
 assert.deepEqual(filter(rows),rows.slice(1))
 assert(preview.hidden)
 assert.equal(preview.href,undefined)
})

test('mixed atlas links validate the entire selection before changing filters',()=>{
 for(const [hash,expected] of [['soleus&structures=shoulder-left',[1]],['&structures=shoulder-left',[0,1]],['soleus&structures=unknown',[0,1,2]],['unknown&structures=shoulder-left',[0,1,2]]]){
  const {env}=start('',{options:[{value:'shoulder-left',dataset:{models:'FJ3262,FJ3279'}}]})
  env.location.hash='#plan-muscle-'+hash
  const joints={options:[],add(o){this.options.push(o)},get selectedOptions(){return this.options.filter(o=>o.selected)}}
  const controls={select:{value:'',add(){}},output:{},'[data-plan-structures]':joints,'[data-clear-structures]':{}}
  env.document.getElementById=()=>({querySelector:q=>controls[q],scrollIntoView(){}})
  const filter=env.PhysioAtlas.planPicker(()=>{})
  const rows=[{structures:['shoulder-left']},{structures:['shoulder-left'],primaryMuscles:['soleus']},{structures:['shoulder-right'],secondaryMuscles:['soleus']}]
  assert.deepEqual(filter(rows),expected.map(i=>rows[i]))
 }
})

test('standalone atlas reproduces all plan structure model sets',()=>{
 const php=fs.readFileSync(require.resolve('../lib/Service/ExerciseData.php'),'utf8')
 const template=fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/templates/models.php'),'utf8')
 const pairs=(s,re)=>Object.fromEntries(Array.from(s.matchAll(re),m=>[m[1],m[2]]))
 const expected=pairs(php,/'([a-z-]+)' => \['[^']+', '([^']+)'\]/g)
 assert.equal(Object.keys(expected).length,38)
 assert.deepEqual(pairs(template,/'([a-z-]+)' => '(FJ[^']+)'/g),expected)
})

test('direct atlas picker combines title, source and anatomy without changing exercise IDs',()=>{
 const {env}=start()
 const source={value:''},query={value:''},clear={},output={},select={value:'soleus',add(){}}
 const controls={select,output,'[data-plan-query]':query,'[data-plan-source]':source,'[data-plan-clear]':clear}
 env.document.getElementById=()=>({querySelector:q=>controls[q]})
 let updates=0
 const filter=env.PhysioAtlas.planPicker(()=>updates++)
 const rows=[{id:'local',title:'Unoszenie pięt',primaryMuscles:['soleus']},
  {id:'atlas',title:'Unoszenie pięt z obciążeniem',fromAtlas:true,secondaryMuscles:['soleus']},
  {id:'other',title:'Unoszenie pięt',fromAtlas:true}]
 query.value=' PIET  unoszenie '
 query.oninput()
 assert.deepEqual(filter(rows),rows.slice(0,2))
 assert.match(output.textContent,/Fizjoterapia: 1 · Atlas: 1/)
 source.value='atlas'
 source.onchange()
 assert.equal(filter(rows)[0],rows[1])
 query.value='obciazeniem'
 assert.deepEqual(filter(rows),[rows[1]])
 source.value='local'
 assert.deepEqual(filter(rows),[])
 let blocked=false
 query.onkeydown({key:'Enter',preventDefault(){blocked=true}})
 assert(blocked)
 clear.onclick()
 assert.equal(updates,3)
 assert.deepEqual(filter(rows),rows)
})

for(const scenario of ['failed request','invalid response','confirmed missing','confirmed present']){
 test('exercise copy deep link distinguishes '+scenario,async()=>{
  const id='a'.repeat(32), origin='https://cloud.example'
  const row={id,title:'Fikcyjne ćwiczenie',editable:true,primaryMuscles:[],secondaryMuscles:[]}
  const {el,fields}=start('/exercise',null,{
   location:{origin,href:origin,hash:'#atlas-copy-'+id},
   fetch:async()=>{
    if(scenario==='failed request')throw new Error('offline')
    return {ok:true,json:async()=>scenario==='invalid response'?{}:scenario==='confirmed present'?[row]:[{...row,id:'b'.repeat(32)}]}
   },
  })
  fields.title.value='Niezapisany formularz'
  await new Promise(resolve=>setImmediate(resolve))
  const status=el.output.textContent
  assert.equal(fields.title.value,'Niezapisany formularz')
  assert.equal(el['[data-load]'].disabled,false)
  if(scenario==='confirmed present'){
   assert.equal(el.select.selectedIndex,0)
   assert.equal(el['[data-copy]'].hidden,false)
   assert.match(status,/Własne ćwiczenia: 1/)
  }else{
   assert.equal(el['[data-copy]'].hidden,true)
   assert.match(status,scenario==='confirmed missing'?/Wskazane ćwiczenie nie jest dostępne/:/Nie udało się odczytać atlasu/)
  }
 })
}
