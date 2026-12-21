const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
for(const app of ['exercise','anatomy']){
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_'+app+'_atlas/js/atlas-media.js'),'utf8')
 function harness(pages){
  let click
  const requests=[]
  vm.runInNewContext(src,{document:{addEventListener(_,fn){click=fn}},OC:{generateUrl:x=>x},AbortController,fetch:async(url,params)=>{
   requests.push(JSON.parse(params.body))
   return {ok:true,json:async()=>pages.shift()}
  }})
  const output={},source={value:'id'}
  const target={hasAttribute:()=>true,parentElement:{querySelector:s=>s.includes('summary')?output:source}}
  return {run:()=>click({target}),requests,output}
 }
 const page={items:[{fileId:'1',name:'a.MP4'}],setVersion:'a'.repeat(64),next:2,partial:false,restart:false}
 test(app+' counts unique readable files across pages',async()=>{
  const h=harness([page,{...page,next:null,partial:true}])
  await h.run()
  assert.equal(h.requests[1].setVersion,page.setVersion)
  assert.match(h.output.textContent,/Filmy 1/)
  assert.match(h.output.textContent,/niepełny/)
 })
 test(app+' discards mixed catalog versions',async()=>{
  const h=harness([page,{...page,next:null,setVersion:'b'.repeat(64)}])
  await h.run()
  assert.match(h.output.textContent,/Nie można/)
 })
}
