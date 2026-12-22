const {test}=require('node:test')
const assert=require('node:assert/strict')
const {registryPage,eligibleReferences,receipt}=require('../apps/nextcloud_patients/js/chart-files.js')
const file={id:'9007199254740993',status:'available',name:'test',version:'a'.repeat(64),location:'b'.repeat(64),versionChanged:false,locationChanged:false}
const page={apiVersion:1,items:[file],next:file.id}
test('preserves string identifiers beyond JS safe integer',()=>{
 assert.equal(registryPage(page,'9007199254740992').next,file.id)
 assert.throws(()=>registryPage(page,file.id))
})
test('rejects missing state and nonmonotone results',()=>{
 assert.throws(()=>registryPage({...page,items:[{...file,versionChanged:null}]},''))
 assert.throws(()=>registryPage({...page,items:[file,file]},''))
})
test('conflicting references exclude the whole ID',()=>{
 const map=new Map([[file.id,file]])
 assert.deepEqual(eligibleReferences([file,file],map),[file.id])
 assert.deepEqual(eligibleReferences([file,{...file,location:'c'}],map),[])
 assert.deepEqual(eligibleReferences([file],new Map()),[])
})
test('count only confirmed writes for requested IDs',()=>{
 const data={apiVersion:1,items:[{id:'2',status:'changed'},{id:'1',status:'added'}]}
 assert.equal(receipt(['1','2'],data).changed,1)
 assert.throws(()=>receipt(['2','3'],data))
 assert.throws(()=>receipt(['2','1'],{...data,items:[data.items[0],data.items[0]]}))
})
