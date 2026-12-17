const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const env={}
vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/measurement-sides.js'),'utf8'),env)
const point=(day,value,sequence)=>({date:'2026-12-'+day,value,sequence})
const left={metric:'ROM',unit:'°',method:'czynny',bodyRegion:'kolano',side:'left',points:[point(11,'12.3',1),point(12,'10',3)]}
const right={...left,side:'right',points:[point(11,'12.1',2),point(12,'11',4)]}
function render(a,b){
 const nodes=[]
 function el(parent,type,textContent){
  const node={type,textContent,children:[],setAttribute(){},addEventListener(key,fn){this[key]=fn},replaceChildren(){this.children=[]}}
  parent.children.push(node)
  nodes.push(node)
  return node
 }
 env.PatientMeasurementSides({children:[]},a,[a,b],el)
 return nodes.filter(n=>['select','output'].includes(n.type))
}
test('same-day differences have stable direction regardless of the starting side',()=>{
 for(const [a,b] of [[left,right],[right,left]]){
  const [day,l,r,out]=render(a,b)
  assert.equal(day.children[0].textContent,'2026-12-12')
  assert.equal(out.textContent,'Prawa − lewa: +1 °')
  day.value='1'
  day.change()
  assert.equal(out.textContent,'Prawa − lewa: -0,2 °')
 }
})
test('unrelated regions, units, methods, dates and scales are excluded',()=>{
 for(const fields of [{method:'bierny'},{bodyRegion:'bark'},{unit:'rad'},{metric:'siła'},{kind:'functional_scale'},{side:'bilateral'},{points:[point(13,'1',9)]}]){
  assert.equal(render(left,{...right,...fields}).length,0)
 }
 assert.equal(render({...left,bodyRegion:''},{...right,bodyRegion:''}).length,0)
})
test('repeated strength measurements require explicit selection again after date change',()=>{
 const strength={metric:'Siła',method:'dynamometr',unit:'N'}
 const [day,l,r,out]=render({...left,...strength},{...right,...strength,points:[...right.points,point(12,'10.000001',5)]})
 assert.match(out.textContent,/Wybierz/)
 r.value='1'
 r.change()
 assert.equal(out.textContent,'Prawa − lewa: +0,000001 N')
 day.value='1'
 day.change()
 day.value='0'
 day.change()
 assert.equal(r.value,'')
 assert.match(out.textContent,/Wybierz/)
})
