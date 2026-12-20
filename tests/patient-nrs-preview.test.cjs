const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync(__dirname+'/../apps/nextcloud_patients/js/nrs-preview.js','utf8')
function setup(extra={},groups=[],fetchImpl){
 const nodes={},requests=[],colors=[],frames=[],inputs=[]
 const body={}, focus={}, doc={body,activeElement:body}
 const context={URL,location:{href:'https://cloud/patient',origin:'https://cloud'},
  document:Object.assign(doc,{getElementById:()=>({dataset:{url:'/mesh/MODELID'}}),
   createElement:tag=>{const el=nodes[tag]={isConnected:true,append(){},setAttribute(){},replaceChildren(){}};if(tag==='canvas')el.getContext=()=>({createImageData:()=>({data:new Uint8Array(4)}),putImageData(){}});if(tag==='input')inputs.push(el);el.focus=()=>{doc.activeElement=el};return el}}),
  window:{AtlasMesh:{decode:()=>[[],[]],renderer:(c,v,f,s,color)=>{colors.push(color.join());return (...args)=>frames.push(args)}}},
  fetch:async url=>{requests.push(url);return fetchImpl ? fetchImpl() : {ok:true,arrayBuffer:async()=>[]}}}
 vm.runInNewContext(source,context)
 context.PatientNrsPreview({append(){}},{metric:'NRS',unit:'pkt',bodyRegion:'FJ1554M · test',
  points:['0','10'].map((value,sequence)=>({date:'2026-01-01',value,sequence})),...extra},groups)
 return {nodes,requests,colors,inputs,frames,doc}
}
test('only mesh ID leaves preview and changing score reuses geometry',async()=>{
 const {nodes,requests,colors}=setup()
 assert.equal(requests.length,0)
 await nodes.button.onclick()
 nodes.select.selectedIndex=0
 nodes.select.onchange()
 assert.deepEqual(colors,['250,40,40','40,160,220'])
 assert.deepEqual(requests,['https://cloud/mesh/FJ1554M'])
})
test('no stale drawing after record switch',async()=>{
 const {nodes,colors}=setup()
 const pending=nodes.button.onclick()
 nodes.button.isConnected=false
 await pending
 assert.equal(colors.length,0)
})
test('skip unrelated or invalid data',()=>{
 for(const data of [{metric:'MRC'},{bodyRegion:'manual'},{points:[{value:'11'}]}])
  assert.equal(setup(data).nodes.button,undefined)
})
const helpers=vm.runInNewContext(source.replace('globalThis.PatientNrsPreview =','return {companions,combined}; globalThis.PatientNrsPreview ='))
test('match day, method and side, keep latest per other structure',()=>{
 const base={bodyRegion:'FJ1234 · test',side:'left',method:'same',metric:'NRS',unit:'pkt',
  points:[{date:'a',sequence:1,value:'2'},{date:'a',sequence:2,value:'0'},{date:'b',sequence:3,value:'9'}]}
 const group={...base,bodyRegion:'FJ1000 · primary'}
 const rows=helpers.companions([group,base,{...base,side:'right',bodyRegion:'FJ2222 · right'},
  {...base,method:'different',bodyRegion:'FJ3333 · other'}],group,'FJ1000','a')
 assert.equal(rows.length,1)
 assert.equal(rows[0].point.sequence,2)
 assert.equal(helpers.companions([base],group,'FJ1000','c').length,0)
})
test('real renderer keeps the front surface independent of order and resets on rotation',()=>{
 const code=require('node:fs').readFileSync(__dirname+'/../apps/nextcloud_anatomy_atlas/js/models.js','utf8')
 const mesh=vm.runInNewContext(code.slice(0,code.indexOf('    function init()'))+'return {renderer}})()')
 let image
 const canvas={width:64,getContext:()=>({createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),putImageData:p=>image=p.data})}
 const part=(z,value)=>({geometry:[[-1,-1,z,1,-1,z,0,1,z],[0,1,2]],point:{value}})
 const parts=[part(0,'0'),part(1,'10')]
 for(const order of [parts,[...parts].reverse()]){
  const draw=helpers.combined(mesh,canvas,order)
  const i=4*(32*64+32)
  draw(0,0,1)
  assert(image[i]>image[i+2])
  draw(Math.PI,0,1)
  assert(image[i]<image[i+2])
 }
})
test('camera survives score changes and resets without loading another mesh',async()=>{
 const {nodes,inputs,frames,requests}=setup()
 await nodes.button.onclick()
 const [yaw,pitch,zoom]=inputs
 yaw.value='90'
 pitch.value='-45'
 zoom.value='150'
 pitch.oninput()
 assert.deepEqual(frames.at(-1),[Math.PI/2,-Math.PI/4,1.5])
 nodes.select.selectedIndex=0
 nodes.select.onchange()
 assert.deepEqual(frames.at(-1),[Math.PI/2,-Math.PI/4,1.5])
 nodes.button.onclick()
 assert.deepEqual(frames.at(-1),[0,0,1])
 assert.equal(requests.length,1)
})

const vas={metric:'VAS 100 mm',unit:'mm',method:'VAS',side:'left',
 points:['0','50','100.000000'].map((value,sequence)=>({date:'2026-01-01',value,sequence}))}
test('VAS uses millimetres and a separate full colour range without reloading geometry',async()=>{
 const {nodes,colors,requests}=setup(vas)
 await nodes.button.onclick()
 for(const i of [1,0]){
  nodes.select.selectedIndex=i
  nodes.select.onchange()
 }
 assert.deepEqual(colors,['250,40,40','145,100,130','40,160,220'])
 assert.match(nodes.p.textContent,/VAS 0 mm/)
 assert.equal(requests.length,1)
})
test('VAS rejects mismatched units and malformed readings',()=>{
 for(const value of ['100.000001','-1','1.1234567','101','',null]){
  assert.equal(setup({...vas,points:[{value}]}).nodes.button,undefined)
 }
 assert.equal(setup({...vas,unit:'pkt'}).nodes.button,undefined)
})
test('repeat readings require explicit choice and never combine VAS with NRS',async()=>{
 const other={...vas,bodyRegion:'FJ1234 · test'}
 const {nodes,inputs,requests,colors}=setup(vas,[other,{...other,metric:'NRS',unit:'pkt',bodyRegion:'FJ2222 · excluded'}])
 await nodes.button.onclick()
 const boxes=inputs.filter(n=>n.type==='checkbox')
 assert.equal(boxes.length,1)
 boxes[0].checked=true
 nodes.select.selectedIndex=0
 await nodes.button.onclick()
 assert.match(nodes.p.textContent,/Wybierz wpis/)
 assert.equal(requests.length,1)
 nodes.select.selectedIndex=2
 await nodes.button.onclick()
 assert.equal(colors.at(-1),'145,100,130')
 assert.match(nodes.p.textContent,/nr 1 · VAS 50 mm/)
 assert.deepEqual(requests,['https://cloud/mesh/FJ1554M','https://cloud/mesh/FJ1234'])
})

test('keyboard focus moves from the hidden loading button to the measurement selector',async()=>{
 const {nodes,doc}=setup()
 const load=nodes.button
 load.focus()
 const pending=load.onclick()
 doc.activeElement=doc.body
 await pending
 assert.equal(load.hidden,true)
 assert.equal(doc.activeElement,nodes.select)
})
test('keyboard focus returns to the retry button after load failure',async()=>{
 const {nodes,doc}=setup({},[],async()=>({ok:false}))
 const load=nodes.button
 load.focus()
 const pending=load.onclick()
 doc.activeElement=doc.body
 await pending
 assert.equal(load.disabled,false)
 assert.equal(doc.activeElement,load)
})
test('preview never steals focus after the user moves to another control',async()=>{
 for(const success of [true,false]){
  const {nodes,doc}=setup({},[],async()=>({ok:success,arrayBuffer:async()=>[]}))
  const load=nodes.button
  load.focus()
  const pending=load.onclick()
  const other={}
  doc.activeElement=other
  await pending
  assert.equal(doc.activeElement,other)
 }
})
