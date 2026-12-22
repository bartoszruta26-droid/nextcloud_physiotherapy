const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
for(const name of ['exercise','anatomy']){
 const source=fs.readFileSync(path.resolve(__dirname,'../apps/nextcloud_'+name+'_atlas/js/atlas-media.js'),'utf8')
 function setup(fetch){
  const scope={document:{addEventListener(){}},OC:{generateUrl:s=>s},fetch}
  vm.runInNewContext(source.replace('    const pending =','    globalThis.syncFiles=registerFiles; const pending ='),scope)
  return scope.syncFiles
 }
 const files=new Map(Array.from({length:51},(_,i)=>[String(i+1),{}]))
 test(name+' batches and reports changed items',async()=>{
  const sizes=[]
  const run=setup(async(url,options)=>{
   const data=JSON.parse(options.body)
   assert.equal(data.module,name)
   assert.equal(data.operation,'include')
   sizes.push(data.ids.length)
   return {ok:true,json:async()=>({apiVersion:1,items:data.ids.map(id=>({id,status:id==='1'?'changed':'added'}))})}
  })
  const result=await run(files,{},()=>{})
  assert.deepEqual(sizes,[50,1])
  assert.equal(result.changed,1)
  assert.equal(result.added,50)
 })
 test(name+' rejects duplicate response IDs',async()=>{
  const run=setup(async()=>({ok:true,json:async()=>({apiVersion:1,items:Array(50).fill({id:'1',status:'added'})})}))
  await assert.rejects(run(files,{},()=>{}))
 })
 test(name+' cancellation prevents writes',async()=>{
  let called=false
  const run=setup(()=>{called=true})
  await assert.rejects(run(files,{aborted:true},()=>{}))
  assert.equal(called,false)
 })
}
