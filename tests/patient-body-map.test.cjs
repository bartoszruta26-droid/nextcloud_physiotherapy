const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/body-map.js'),'utf8')
function setup(marker=false){
 const node=tag=>({tag,children:[],classList:{toggle(){}},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
  appendChild(n){this.children.push(n)},replaceChildren(){this.children=[]}})
 const ctx={Event,document:{createElement:node,createElementNS:(_,tag)=>node(tag)}}
 vm.runInNewContext(src,ctx)
 const parent=node(),events=[]
 const field=()=>({value:'',dispatchEvent(e){events.push(e.type)}})
 const region=field(),side=field()
 ctx.PatientBodyMap(parent,region,side,marker,()=>events.push('changed'))
 const [,,views,svg,select,message,apply]=parent.children[0].children
 return {region,side,events,svg,select,message,apply,back:views.children[1]}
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
