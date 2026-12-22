const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
function node(tag){
 return {tag,style:{},children:[],appendChild(child){this.children.push(child)},replaceChildren(){this.children=[]},
  setAttribute(name,value){this[name]=value},value:''}
}
function setup(){
 const scope={document:{createElement:node,createElementNS:(_,tag)=>node(tag)}}
 for(const file of ['body-map','neurology']){
  const src=fs.readFileSync(path.resolve(__dirname,'../apps/nextcloud_patients/js/'+file+'.js'),'utf8')
  vm.runInNewContext(src.replace('globalThis.PatientNeurology={','globalThis.PatientNeurology={surfaceRows,surfaceReview,surfaceExams,coverage,historySurface,'),scope)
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


function sample(){
 const {PatientSurface,PatientNeurology:api}=setup()
 const regions=PatientSurface.regions()
 const point=(sequence,values)=>({sequence,date:'2026-01-02',...values})
 const series=[
  {category:'myotome',region:regions[0],method:'Próba',points:[point(10,{right:'X'}),point(2,{left:'0',right:'Y'})]},
  {category:'sensation',region:'?',method:'Test',points:[point(2,{central:'Z'})]}
 ]
 return {api,regions,series,exams:api.surfaceExams(series)}
}
test('same-day chronology and separate off-map findings',()=>{
 const {api,exams,regions}=sample()
 assert.deepEqual(Array.from(exams,e=>e.sequence),[2,10])
 const data=api.coverage(...exams,regions,'','')
 assert.equal(data.outside[0][0].value,'Z')
 assert.equal(data.zones.size,2)
 assert.equal(data.zones.get('left:'+regions[0])[0][0].value,'0')
 assert.equal(data.zones.get('left:'+regions[0])[1].length,0)
})
test('category and normalized search apply to both entries',()=>{
 const {api,exams,regions}=sample()
 const data=api.coverage(...exams,regions,'myotome','proba')
 assert.equal(data.outside[0].length,0)
 assert.deepEqual(Array.from(data.zones.get('right:'+regions[0]),rows=>rows.length),[1,1])
 assert.equal(api.coverage(...exams,regions,'sensation','proba').zones.size,0)
})
test('same entry hides overlay and clears earlier findings',()=>{
 const {api,series}=sample()
 const host=node('div')
 api.historySurface(host,series)
 const panel=host.children[0]
 panel.open=true
 panel.ontoggle()
 const [, ,first,second,,,status,map,,,results]=panel.children
 assert.equal(map.hidden,false)
 assert.ok(results.children.length)
 second.children[0].value=first.children[0].value
 second.children[0].onchange()
 assert.equal(map.hidden,true)
 assert.equal(results.children.length,0)
 assert.match(status.textContent,/różne/)
})
