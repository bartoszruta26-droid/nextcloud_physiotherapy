const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
function node(tag){
 return {tag,children:[],appendChild(child){this.children.push(child)},replaceChildren(){this.children=[]},
  setAttribute(name,value){this[name]=value},value:''}
}
function setup(){
 const scope={document:{createElement:node,createElementNS:(_,tag)=>node(tag)}}
 for(const file of ['body-map','neurology']){
  const src=fs.readFileSync(path.resolve(__dirname,'../apps/nextcloud_patients/js/'+file+'.js'),'utf8')
  vm.runInNewContext(src.replace('globalThis.PatientNeurology={','globalThis.PatientNeurology={surfaceRows,surfaceReview,'),scope)
 }
 return scope
}
test('patient left mirrors between front and back',()=>{
 const paths=[]
 setup().PatientSurface.draw(node('div'),(p,r,s)=>{if(s==='left')paths.push([r,p.transform])})
 assert.ok(paths.length>0)
 for(const [name,transform] of paths)assert.equal(transform.includes('scale(-1'),name.endsWith('przód'))
})
test('unlocated and unsided results remain textual',()=>{
 const {PatientNeurology,PatientSurface}=setup()
 const regions=PatientSurface.regions()
 const rows=PatientNeurology.surfaceRows([{region:regions[0],central:'a'},{region:'?',right:'b'}],regions)
 assert.deepEqual(Array.from(rows,r=>r.mapped),[false,false])
})
test('a bilateral result retains both sides and text zero',()=>{
 const rows=setup().PatientNeurology.surfaceRows([{region:'A',left:'0',right:'x'}],['A'])
 assert.deepEqual(Array.from(rows,r=>[r.side,r.value,r.mapped]),[['left','0',true],['right','x',true]])
})
test('surface click narrows results and category filter updates count',()=>{
 const {PatientNeurology,PatientSurface}=setup()
 const host=node('div')
 PatientNeurology.surfaceReview(host,[{region:PatientSurface.regions()[0],category:'dermatome',method:'test',left:'L',right:'R'}])
 const panel=host.children[0]
 panel.open=true
 panel.ontoggle()
 const [,,label,,figures,status,results]=panel.children
 assert.equal(results.children[0].children.length,2)
 figures.children[0].children[1].children[0].onclick()
 assert.equal(results.children[0].children.length,1)
 label.children[0].value='myotome'
 label.children[0].onchange()
 assert.match(status.textContent,/0 z 0/)
})

