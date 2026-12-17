const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/body-map.js'),'utf8')
function setup(marker=false,href){
 const node=tag=>({tag,style:{},children:[],classList:{toggle(){}},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
  appendChild(n){this.children.push(n)},replaceChildren(){this.children=[]}})
 const ctx={Event,URL,location:{origin:"https://cloud.example"},document:{querySelector:()=>href?{href}:null,createElement:node,createElementNS:(_,tag)=>node(tag)}}
 vm.runInNewContext(src,ctx)
 const parent=node(),events=[]
 const field=()=>({value:'',dispatchEvent(e){events.push(e.type)}})
 const region=field(),side=field()
 ctx.PatientBodyMap(parent,region,side,marker,()=>events.push('changed'))
 const [,,views,svg,select,message,apply]=parent.children[0].children
 return {atlas:parent.children[0].children.at(-1),api:ctx.PatientBodyPreview,region,side,events,svg,select,message,apply,back:views.children[1]}
}
test('front and rear use patient laterality for every path, with explicit confirmation',()=>{
 const {region,side,events,svg,back,apply}=setup()
 assert.equal(svg.children.length,32)
 for(const path of svg.children)path.onclick()
 assert.equal(region.value,'')
 svg.children[24].onclick()
 apply.onclick()
 assert.equal(region.value,'Kolano · przód')
 assert.equal(side.value,'right')
 back.onclick()
 assert.equal(apply.disabled,true)
 svg.children[24].onclick()
 apply.onclick()
 assert.equal(region.value,'Kolano · tył')
 assert.equal(side.value,'left')
 assert.deepEqual(events,['changed','input','change','changed','input','change'])
})
test('keyboard selection supplies the examination marker vocabulary',()=>{
 const {select,back,apply,side,region}=setup(true)
 back.onclick()
 select.value='19'
 select.onchange()
 apply.onclick()
 assert.equal(side.value,'Prawa')
 assert.equal(region.value,'Okolica lędźwiowa · tył')
})
test('atlas or manual change after selection cancels the pending overwrite',()=>{
 const {region,side,svg,events,apply}=setup()
 svg.children[0].onclick()
 region.value='FJ1234 · test'
 apply.onclick()
 assert.equal(region.value,'FJ1234 · test')
 assert.equal(apply.disabled,true)
 svg.children[1].onclick()
 side.value='bilateral'
 apply.onclick()
 assert.equal(side.value,'bilateral')
 assert.deepEqual(events,[])
})
test('all 64 clickable zones agree with the list and mirror patient sides',()=>{
 const {svg,select,side,apply,back}=setup()
 for(const rear of [false,true]){
  if(rear)back.onclick()
  assert.equal(select.children.length,33)
  for(const [i,path] of svg.children.entries()){
   path.onclick()
   assert.equal(select.value,String(i))
   assert.equal(path.children[0].textContent,select.children[i+1].textContent)
   apply.onclick()
   assert.equal(side.value,Boolean(i%2)!==rear?'left':'right')
  }
 }
})

function record(){
 return {children:[],appendChild(n){this.children.push(n)}}
}
function expand(host){
 const panel=host.children[0]
 assert.equal(panel.children.length,1)
 panel.open=true
 panel.ontoggle()
 assert.equal(panel.ontoggle,null)
 return panel.children
}
test('saved markers reproduce all 64 choices with lazy read-only geometry',()=>{
 const {api,svg,apply,region,side,back}=setup(true)
 for(const rear of [false,true]){
  if(rear)back.onclick()
  for(const [i,path] of svg.children.entries()){
   path.onclick()
   apply.onclick()
   const host=record()
   api.marker(host,{markerType:['Blizna','Uraz','Obszar terapii'][i%3],markerRegion:region.value,markerSide:side.value})
   const [,figure]=expand(host)
   const active=figure.children.filter(p=>p.class==='selected')
   assert.equal(active.length,1)
   assert.equal(active[0],figure.children[i])
   assert.equal(active[0].onclick,undefined)
  }
 }
})
test('bilateral pain map switches between historical readings without mutating data',()=>{
 const {api}=setup()
 for(const [metric,unit,value] of [['NRS','pkt','10'],['VAS 100 mm','mm','50.5']]){
  const host=record()
  const group={metric,unit,bodyRegion:'Kolano · przód',side:'bilateral',points:['0',value].map((value,sequence)=>({date:'2026-12-10',value,sequence}))}
  const before=JSON.stringify(group)
  api.history(host,group)
  const [,figure,,select,output]=expand(host)
  const active=figure.children.filter(p=>p.class==='selected')
  assert.equal(active.length,2)
  assert(output.textContent.includes(value))
  for(const path of active)assert.equal(path.style.fill,unit==='pkt'?'rgb(250,40,40)':'rgb(146,99,129)')
  select.value='0'
  select.onchange()
  for(const path of active)assert.equal(path.style.fill,'rgb(40,160,220)')
  assert.equal(JSON.stringify(group),before)
 }
})
test('no inferred zone for free text, mesh IDs, unspecified sides or invalid scales',()=>{
 const {api}=setup()
 const host=record()
 const base={metric:'NRS',unit:'pkt',bodyRegion:'Kolano · przód',side:'left',points:[{value:'5'}]}
 for(const diff of [{bodyRegion:'Kolano'},{bodyRegion:'FJ1234 · Kolano · przód'},{side:'midline'},{unit:'mm'},{points:[{value:'11'}]},{points:[{value:'1.2'}]}])api.history(host,{...base,...diff})
 assert.equal(host.children.length,0)
})

const layerCode=fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/layers.js'),'utf8')
const resolveJoints=vm.runInNewContext(layerCode+'\natlasJointSelection',{window:{}})
const template=fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/templates/models.php'),'utf8')
const catalogue=Array.from(template.matchAll(/'([a-z-]+)' => '(FJ[^']+)'/g),m=>[m[1],m[2].split(',')])
const options=new Set(catalogue.flatMap(([,ids])=>ids))
const baseUrl='https://cloud.example/atlas?patient=private#muscles=old'
test('24 mapped zones use sided sets from the atlas and omit patient context',()=>{
 const {svg,back,atlas}=setup(false,baseUrl)
 let count=0
 for(const rear of [false,true]){
  if(rear)back.onclick()
  for(const [i,path] of svg.children.entries()){
   path.onclick()
   const link=atlas.children[0]
   if(!link)continue
   count++
   const url=new URL(link.href)
   assert.equal(url.search,'')
   assert.equal(link.rel,'noopener noreferrer')
   const side=Boolean(i%2)!==rear?'left':'right'
   assert(url.hash.slice(8).split(',').every(key=>key.endsWith('-'+side)))
   const {ids}=resolveJoints(url.hash,options,catalogue)
   assert(ids.length>=2)
   assert.equal(ids.length,new Set(ids).size)
  }
 }
 assert.equal(count,24)
})
test('bilateral history resolves both sides and rejects partial sets',()=>{
 const {api}=setup(true,baseUrl)
 const host=record()
 api.marker(host,{markerType:'Uraz',markerRegion:'Kolano · tył',markerSide:'Obustronnie'})
 const link=expand(host).at(-1)
 assert.equal(link.href,'https://cloud.example/atlas#joints=knee-left,knee-right')
 const hash=new URL(link.href).hash
 assert.equal(resolveJoints(hash,options,catalogue).ids.length,6)
 const partial=new Set(options)
 partial.delete('FJ3259')
 assert.equal(resolveJoints(hash,partial,catalogue).ids.length,0)
 assert.equal(resolveJoints(hash+',unknown',options,catalogue).ids.length,0)
})
test('external atlas origins never receive a region link',()=>{
 const {svg,atlas}=setup(false,'https://other.example/atlas')
 svg.children[24].onclick()
 assert.equal(atlas.children.length,0)
})
