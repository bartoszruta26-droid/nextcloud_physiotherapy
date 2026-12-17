const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync(__dirname+'/../apps/nextcloud_patients/js/nrs-preview.js','utf8')
function setup(extra={}){
 const nodes={},requests=[],colors=[]
 const context={URL,location:{href:'https://cloud/patient',origin:'https://cloud'},
  document:{getElementById:()=>({dataset:{url:'/mesh/MODELID'}}),
   createElement:tag=>nodes[tag]={isConnected:true,append(){},setAttribute(){},replaceChildren(){}}},
  window:{AtlasMesh:{decode:()=>[[],[]],renderer:(c,v,f,s,color)=>{colors.push(color.join());return ()=>{}}}},
  fetch:async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>[]}}}
 vm.runInNewContext(source,context)
 context.PatientNrsPreview({append(){}},{metric:'NRS',unit:'pkt',bodyRegion:'FJ1554M · test',
  points:['0','10'].map((value,sequence)=>({date:'2026-01-01',value,sequence})),...extra})
 return {nodes,requests,colors}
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
