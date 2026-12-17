const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../apps/nextcloud_patients/js/patients.js','utf8')
function render(points){
 const nodes=[]
 function el(parent,tag,textContent){
  const node={tag,textContent,setAttribute(){},addEventListener(key,fn){this[key]=fn}}
  nodes.push(node)
  return node
 }
 const compare=vm.runInNewContext('('+source.slice(source.indexOf(' function compareMeasurements'),source.indexOf(' function renderHistory')).trim()+')',{el})
 compare({}, {points,unit:'pkt'})
 return nodes
}
const series=['0','3.2','2.1'].map((value,sequence)=>({value,sequence,date:sequence?'2026-03-30':'2026-03-28'}))
test('single entry has no comparison',()=>assert.equal(render(series.slice(0,1)).length,0))
test('same-day entries remain distinct and default to latest pair',()=>{
 const nodes=render(series)
 assert.match(nodes.at(-1).textContent,/Ten sam dzień.*-1,1 pkt/)
 assert.deepEqual(nodes.filter(n=>n.tag==='option').slice(1,3).map(n=>n.textContent),['2026-03-30 · nr 1 · 3.2 pkt','2026-03-30 · nr 2 · 2.1 pkt'])
})
test('chronological selection, zero and calendar days across a clock change',()=>{
 const nodes=render(series)
 const [a,b]=nodes.filter(n=>n.tag==='select')
 a.value='0'
 a.change()
 assert.match(nodes.at(-1).textContent,/2 dni · 0 → 2.1 pkt · różnica \+2,1 pkt/)
 b.value='0'
 b.change()
 assert.match(nodes.at(-1).textContent,/kolejności/)
 a.value='2'
 a.change()
 assert.match(nodes.at(-1).textContent,/kolejności/)
})
test('no change and six-place differences remain visible',()=>{
 const rows=series.map((p,i)=>({...p,value:i?'0.000001':'0'}))
 const nodes=render(rows)
 assert.match(nodes.at(-1).textContent,/różnica 0 pkt/)
 const first=nodes.find(n=>n.tag==='select')
 first.value='0'
 first.change()
 assert.match(nodes.at(-1).textContent,/\+0,000001 pkt/)
})
