const test=require('node:test')
const assert=require('node:assert/strict')
const {indexFiles,changes}=require('../apps/nextcloud_patients/js/chart-files.js')
const file={id:'9',status:'available',name:'sample',location:'a'.repeat(64),version:'b'.repeat(64)}
const missing={id:'2',status:'unavailable'}
const read=items=>indexFiles(['9','2'],{apiVersion:1,items})
test('bind files by ID despite response order',()=>{
 const result=read([missing,file])
 assert.equal(result.get('9').name,'sample')
 assert.equal(result.get('2').status,'unavailable')
 assert.match(changes({...file,location:'c'.repeat(64)},file),/inna ścieżka/)
})
test('reject incomplete, duplicate, foreign and malformed results',()=>{
 for(const rows of [[file],[file,file],[file,{...missing,id:'3'}],[missing,{...file,version:null}],[file,{...missing,status:'unknown'}]]){
  assert.throws(()=>read(rows))
 }
 assert.throws(()=>indexFiles(['9'],{apiVersion:2,items:[file]}))
})
