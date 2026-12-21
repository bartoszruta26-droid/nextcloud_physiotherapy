const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(__dirname+'/../apps/nextcloud_patients/js/patients.js','utf8')
function form(){
 const nodes=[]
 let focused
 function el(parent,tag,label){
  const node={tag,label,value:'',focus(){focused=this},remove(){},setAttribute(){},addEventListener(key,fn){this[key]=fn},setCustomValidity(v){this.error=v}}
  nodes.push(node)
  return node
 }
 const field=el(null,'textarea')
 field.value='Opis własny'
 const mount=vm.runInNewContext('('+src.slice(src.indexOf(' function orthopedicTests'),src.indexOf(' mf.elements.kind.addEventListener')).trim()+')',{el})
 mount({querySelector:()=>field})
 const add=()=>nodes.find(n=>n.label==='Dodaj test').onclick()
 const fill=(side,result)=>{
  add()
  const fields=nodes.filter(n=>['input','select'].includes(n.tag)).slice(-5)
  fields.forEach((f,i)=>f.value=['Lachmana','Kolano',side,result,''][i])
  nodes.find(n=>n.tag==='fieldset').input()
 }
 return {field,add,fill,focus:()=>focused,
  remove:(index=0)=>nodes.filter(n=>n.label==='Usuń test')[index].onclick()}
}
test('two sides retain separate results and retries do not duplicate notes',()=>{
 const {field,fill}=form()
 fill('Lewa','Ujemny')
 fill('Prawa','Niejednoznaczny')
 const expected='Opis własny\nTest · Lachmana · Kolano · Lewa · Ujemny\nTest · Lachmana · Kolano · Prawa · Niejednoznaczny'
 assert.equal(field.collectTests(),expected)
 assert.equal(field.collectTests(),expected)
 assert.equal(field.error,'')
 assert.equal(field.value,'Opis własny')
})
test('no default finding, removal restores existing description',()=>{
 const {field,add,remove}=form()
 add()
 assert.equal(field.collectTests(),null)
 assert(field.error)
 remove()
 assert.equal(field.error,'')
 assert.equal(field.collectTests(),'Opis własny')
})
test('combined length is checked without truncation and forms are isolated',()=>{
 const {field,fill}=form()
 field.value='a'.repeat(1999)
 fill('Lewa','Dodatni')
 assert.match(field.error,/2000/)
 assert.equal(field.value.length,1999)
 assert.equal(form().field.collectTests(),'Opis własny')
})
test('medical submission retains tests and markers, blocks incomplete rows and preserves edits during save',async()=>{
 const {field,fill,add,remove}=form()
 field.dataset={detail:'functionalTests'}
 field.value=''
 const marker={dataset:{detail:'markerType'},value:'Blizna'}
 const button={},ms={}
 let submit,finish,sent,resets=0
 const mf={elements:{kind:{value:'examination'},body:{value:'Test'},eventDate:{value:'2026-01-01'}},
  querySelector:()=>button,addEventListener:(_,handler)=>{submit=handler}}
 const context={mf,ms,detailBox:{querySelectorAll:()=>[field,marker]},medicalPatient:{id:'fixture',revision:1},
  clearBodyHistory(){},clearHistory(){},clearAudit(){},loadMedical(){},load(){},resetEntry(){resets++},
  req:(_,method,payload)=>new Promise(resolve=>{sent=payload;finish=resolve})}
 vm.runInNewContext(src.slice(src.indexOf(' function readDetails('),src.indexOf(' const fields='))+
  src.slice(src.indexOf(" mf.addEventListener('submit'"),src.indexOf(' const historySelect=')),context)
 const event={preventDefault(){}}
 add()
 await submit(event)
 assert.equal(sent,undefined)
 assert.equal(button.disabled,false)
 remove()
 fill('Lewa','Ujemny')
 const pending=submit(event)
 assert.equal(sent.entry.details.functionalTests,'Test · Lachmana · Kolano · Lewa · Ujemny')
 assert.equal(sent.entry.details.markerType,'Blizna')
 fill('Prawa','Niejednoznaczny')
 finish({revision:2})
 await pending
 assert.equal(resets,0)
 assert.match(ms.textContent,/Zachowano/)
 const retry=submit(event)
 assert.equal(sent.entry.details.functionalTests.split('\n').length,2)
 finish({revision:3})
 await retry
 assert.equal(resets,1)
})
test('removing an incomplete row preserves the completed row and restores keyboard focus',()=>{
 const {field,fill,add,remove,focus}=form()
 fill('Lewa','Ujemny')
 const complete=field.collectTests()
 add()
 assert.equal(focus().tag,'input')
 assert.equal(field.collectTests(),null)
 assert.match(field.error,/Uzupełnij/)
 remove(1)
 assert.equal(field.error,'')
 assert.equal(field.collectTests(),complete)
 assert.equal(field.value,'Opis własny')
 assert.equal(focus().label,'Dodaj test')
})
