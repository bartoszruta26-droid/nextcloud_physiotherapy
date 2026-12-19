const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_patients/js',file+'.js'),'utf8')
test('motion report preserves drafts and rejects overflow or duplicates',()=>{
 const s=read('patients')
 const append=vm.runInNewContext(s.slice(s.indexOf(' function appendMotionReport'),s.indexOf(' function resetEntry'))+';appendMotionReport',{Event})
 const field={value:'abc',maxLength:7,dispatchEvent(){},focus(){}}
 append(field,'xyz')
 assert.equal(field.value,'abc')
 field.maxLength=80
 append(field,'xyz')
 append(field,'xyz')
 assert.equal(field.value,'abc\n\nxyz')
})
test('only reviewed complete cycles transfer and reset disconnects chart',()=>{
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.readyState=4}
  append(e){this.children.push(e)}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  pause(){}
  all(){return [this,...this.children.flatMap(n=>n.all())]}
 }
 const root=new Node()
 const ctx={document:{getElementById:()=>root,createElement:t=>new Node(t)},URL:{createObjectURL:()=>'blob:demo',revokeObjectURL(){}}}
 vm.runInNewContext(read('motion-review'),ctx)
 const sent=[]
 ctx.PatientMotionReview.connect(t=>sent.push(t))
 const find=fn=>root.all().find(fn)
 const input=find(n=>n.type==='file')
 input.files=[{type:'video/mp4',name:'private.mp4'}];input.onchange()
 const media=find(n=>n.tag==='video'),mark=find(n=>n.textContent==='Zaznacz kontakt')
 const preview=find(n=>n.textContent==='Przygotuj raport do sprawdzenia')
 const send=find(n=>n.textContent==='Dodaj sprawdzony raport do szkicu')
 for(const t of [0,1]){media.currentTime=t;mark.onclick()}
 preview.onclick();assert.equal(send.disabled,true)
 media.currentTime=2;mark.onclick();preview.onclick();send.onclick()
 assert.match(sent[0],/Lewa stopa · pełne cykle 1/)
 assert.doesNotMatch(sent[0],/private|blob:/)
 media.currentTime=3;mark.onclick();assert.equal(send.disabled,true)
 preview.onclick();ctx.PatientMotionReview.reset();send.onclick()
 assert.equal(sent.length,1);assert.equal(send.hidden,true)
})
