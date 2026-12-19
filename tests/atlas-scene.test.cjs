// Run with Playwright and Chromium. Serve local manifest assets without a Nextcloud instance.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const root=__dirname+'/../apps/nextcloud_anatomy_atlas/'
const read=p=>fs.readFileSync(root+p,'utf8')
const dirs=[...read('lib/Service/ModelLibrary.php').split('private const GROUPS = [')[1].split('];')[0].matchAll(/'([^']*)' => '([^']+)'/g)]
const assets=new Map()
let options=''
for(const [,dir,group] of dirs){
 const base=root+'third_party/bodyparts3d-43/'+dir
 for(const line of fs.readFileSync(base+'manifest.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const f=line.split('\t'), glb=dir==='muscle-packs/'
  const id=glb?f[1]:f[6].split('/').pop().split('_')[0]
  options+='<option value="'+id+'">'+(f[10]||group)+' · '+f[glb?3:2]+' · '+f[glb?2:1]+' · '+id+'</option>'
  assets.set(id,()=>{
   const data=fs.readFileSync(base+f[0]+(glb?'.glb':''))
   return f[10]?zlib.gunzipSync(data.subarray(+f[7],+f[7]+ +f[8])):data
  })
 }
}
const vm=require('node:vm')
async function run(){
 const source=[...options.matchAll(/value="([^"]+)">([^<]+)</g)].map(([,value,text])=>({value,text,dataset:{}}))
 const select={options:source,replaceChildren(...list){this.options=list},get selectedOptions(){return this.options.slice(0,1)},get value(){return this.options[0]?.value}}
 const picker={items:[],add(o){this.items.push(o)},replaceChildren(){this.items=[]}}
 const canvas={setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:20,height:20}),width:20,height:20,getContext:()=>({createImageData:()=>({data:new Uint8ClampedArray(1600)}),putImageData(){}})}
 const node=()=>({value:'',append(){},removeAttribute(){}})
 const container=init=>Object.assign(init,{querySelector(k){return this[k]??=node()},querySelectorAll:()=>[]})
 const viewer=container({select,canvas:{...canvas},dataset:{url:'MODELID'}})
 const layers=container({select:picker,canvas,'[data-scale]':{value:100}})
 let pending=0,peak=0,scene
 const env={window:{atlasGPU:()=>({clear(){},hit(x,y,through){return through?1:0},draw(parts){scene=parts}})},TextDecoder,AbortController,setTimeout,clearTimeout,
  Option:class{constructor(text,value){Object.assign(this,{text,value})}},
  document:{querySelector:s=>s==='#bp-view'?viewer:layers,createElement:node},
  requestAnimationFrame:fn=>fn(),cancelAnimationFrame(){},
  fetch:async id=>{
   pending++;peak=Math.max(peak,pending)
   await Promise.resolve()
   pending--
   const data=assets.get(id)()
   return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.length)}
  }}
 for(const name of ['systems','layers','models']) vm.runInNewContext(read('js/'+name+'.js'),env)
 const filter=viewer['[data-system-filter]']
 const review=viewer['[data-review]']
 review.value='mesh'
 review.onchange()
 assert.equal(select.options.length,20)
 review.value='other'
 review.onchange()
 assert.equal(select.options.length,651)
 review.value='repeat'
 review.onchange()
 assert.equal(select.options.length,297)
 assert.equal(new Set(select.options.map(o=>o.dataset.sourceName)).size,71)
 filter.value='Pokarmowy'
 filter.onchange()
 assert(select.options.every(o=>o.dataset.system==='Pokarmowy'))
 const search=viewer['[type=search]']
 search.value='Cystic duct'
 search.oninput()
 await layers['[data-compare]'].onclick()
 assert.deepEqual(Array.from(scene,p=>p.id).sort(),['FJ3080','FJ4526'])
 await layers['[data-compare]'].onclick()
 assert.equal(scene.length,2)
 viewer['[data-all]'].onclick()
 assert.equal(select.options.length,3210)
 filter.value='Limfatyczny'
 filter.onchange()
 assert.equal(select.options.length,3)
 await layers['[data-skeleton]'].onclick()
 console.log(layers.output.textContent)
 assert(!layers.output.textContent.includes('Błąd'))
 assert(scene.length>200)
 assert.equal(peak,4)
 assert(scene.every(p=>p.group.label==='Kostno-stawowy'))
 const click=shiftKey=>{
  const event={clientX:5,clientY:5,shiftKey}
  canvas.onpointerdown(event)
  canvas.onpointerup(event)
  return picker.selectedIndex
 }
 assert.equal(click(false),0)
 assert.equal(click(true),1)
 layers['[data-through]'].checked=true
 assert.equal(click(false),1)
 layers['[data-through]'].checked=false
 env.URL=URL
 env.location=new URL('https://cloud.example/atlas')
 const choose={hasAttribute:key=>key==='data-choose-structure'}
 layers['[data-plan-muscle]'].nextElementSibling=choose
 const sent=[]
 env.window.opener={postMessage:(data,origin)=>sent.push([data,origin]),focus(){}}
 env.location.hash='choose-for-measurement'
 click(false)
 assert.equal(choose.hidden,false)
 choose.onclick()
 assert.equal(sent[0][0].id,scene[0].id)
 assert.deepEqual(Object.keys(sent[0][0]).sort(),['id','name','type'])
 assert.equal(sent[0][1],env.location.origin)
 env.location.hash=''
 click(false)
 assert.equal(choose.hidden,true)
 viewer.dataset.physio='/plans'
 scene[0].option.dataset.muscle='soleus'
 scene[1].option.dataset.muscle='biceps-brachii'
 layers['[data-multi]'].checked=true
 click(false)
 click(true)
 assert.equal(layers['[data-mark-plan]'].href,'https://cloud.example/plans#plan-muscle-soleus,biceps-brachii')
 assert.equal(layers['[data-mark-count]'].textContent,'Zaznaczono: 2')
 assert(picker.items[0].text.startsWith('✓ '))
 layers['[data-mark-alpha]'].oninput({target:{value:75}})
 assert.equal(scene.filter(p=>p.alpha===.25).length,2)
 layers['[data-mark-hide]'].onclick()
 assert.equal(scene.filter(p=>p.hidden).length,2)
 layers['[data-mark-show]'].onclick()
 assert(scene.every(p=>!p.hidden && p.alpha===1))
 layers['[data-mark-solo]'].onclick()
 assert.equal(scene.filter(p=>!p.hidden).length,2)
 layers['[data-mark]'].onclick()
 assert.equal(layers['[data-mark-count]'].textContent,'Zaznaczono: 1')
 layers['[data-unmark]'].onclick()
 assert(layers['[data-mark-actions]'].disabled)
 assert(layers['[data-mark-plan]'].hidden)
 delete scene[0].option.dataset.muscle
 delete scene[1].option.dataset.muscle
 click(false)
 assert(layers['[data-mark-plan]'].hidden)
 assert.match(layers['[data-mark-summary]'].textContent,/bez powiązania: 1/)
 layers['[data-unmark]'].onclick()
 assert(!picker.items[0].text.startsWith('✓ '))
 layers['[data-restore]'].onclick()
 layers['[data-multi]'].checked=false
 const before=scene.length
 await layers['[data-batch]'].onclick()
 assert.equal(scene.length,before+3)
 layers['[data-alpha]'].oninput({target:{value:50}})
 assert.equal(layers['[data-engine]'].textContent,'WebGL 2')
 layers['[data-hide]'].onclick()
 assert.equal(layers['[data-engine]'].textContent,'WebGL 2')
 layers['[data-restore]'].onclick()
 assert(scene.every(p=>!p.hidden && p.alpha===1))
 layers["[data-solo]"].onclick()
 assert.equal(scene.filter(p=>!p.hidden).length,1)
 layers["[data-solo-system]"].onclick()
 assert.equal(scene.filter(p=>!p.hidden && !p.group.hidden).length,3)
 layers["[data-alpha]"].oninput({target:{value:40}})
 layers["[data-group-alpha]"].onclick()
 assert.equal(scene.filter(p=>p.alpha===0.6).length,3)
 layers["[data-restore]"].onclick()
 await layers["[data-system-add]"].onclick()
 assert.equal(scene.length,before+3)
 const interrupted=layers["[data-body]"].onclick()
 layers["[data-stop]"].onclick()
 await interrupted
 assert.equal(scene.length,before+3)
 if(process.env.ATLAS_FULL_TEST){
  await layers["[data-body]"].onclick()
  assert.equal(scene.length,3210)
  const hashes=new Map()
  for(const p of scene){
   const hash=require("node:crypto").createHash("sha256").update(p.mesh[0]).update(p.mesh[1]).digest("hex")
   if(hashes.has(hash)){
    const other=hashes.get(hash)
    assert.equal(p.mesh,other.mesh)
    assert.notEqual(p,other)
    assert.equal(p.option.dataset.twin,other.id)
    assert.equal(other.option.dataset.twin,p.id)
    assert.notEqual(p.option.dataset.region,'Pozostałe')
    assert.notEqual(other.option.dataset.region,'Pozostałe')
   }
   hashes.set(hash,p)
  }
  assert.equal(hashes.size,3200)
  const meshes=new Set(scene.map(p=>p.mesh))
  assert.equal(meshes.size,3200)
  console.log('Shared geometry bytes',[...meshes].reduce((n,[v,f])=>n+v.byteLength+f.byteLength,0))
  assert.equal(new Set(scene.map(p=>p.id)).size,3210)
  assert.equal(new Set(scene.map(p=>p.group.label)).size,12)
  const representatives=new Map(scene.map((p,i)=>[p.group,i]))
  for(const index of representatives.values()){
   picker.selectedIndex=index
   layers["[data-mark]"].onclick()
  }
  layers["[data-mark-solo]"].onclick()
  assert.equal(scene.filter(p=>!p.hidden && !p.group.hidden).length,12)
  layers["[data-mark-alpha]"].oninput({target:{value:40}})
  assert.equal(scene.filter(p=>p.alpha===.6).length,12)
  layers["[data-restore]"].onclick()
  assert.equal(scene.filter(p=>!p.hidden && !p.group.hidden && p.alpha===1).length,3210)
  console.log("Geometry bytes",scene.reduce((n,p)=>n+p.mesh[0].byteLength+p.mesh[1].byteLength,0))
  layers["[data-empty]"].onclick()
  assert.equal(layers["[data-mark-count]"].textContent,"Zaznaczono: 0")
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
