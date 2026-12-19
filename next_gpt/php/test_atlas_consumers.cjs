const vm=require('node:vm'), assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
for(const app of ['anatomy','exercise']){
 let click,requests=[],pages=[],rows=[],status={}
 const list={replaceChildren(){rows=[]},append(r){rows.push(r)}}
 const button={value:'ex1',dataset:{},parentElement:{querySelector:q=>q==='ul'?list:q==='li'?rows[0]:status}}
 const document={addEventListener:(k,fn)=>click=()=>fn({target:{closest:()=>button}}),createElement:()=>({append(link){this.name=link.textContent}})}
 const fetch=async(url,o)=>{requests.push(JSON.parse(o.body));let p=pages.shift();return {ok:!!p,status:403,json:async()=>p}}
 vm.runInNewContext(fs.readFileSync('apps/nextcloud_'+app+'_atlas/js/atlas-media.js','utf8'),{document,fetch,OC:{generateUrl:x=>x}})
 const page=(c,next=null)=>({setVersion:c.repeat(64),next,restart:false,items:[{fileId:'2',name:c}]})
 pages=[page('a',20),{restart:true},page('b'),page('c',30),null,{restart:true},{restart:true}]
 await click();await click()
 assert.deepEqual(rows.map(x=>x.name),['b'])
 assert.equal(requests[1].setVersion,'a'.repeat(64))
 assert.equal(requests[2].after,0)
 assert.equal(requests[2].setVersion,'latest')
 await click();await click()
 assert.equal(rows.length,0);assert.match(status.textContent,/Brak dostępu/)
 await click();assert.equal(requests.length,7);assert.equal(button.disabled,false)
 assert.match(status.textContent,/nadal/)
 console.log(app,'passed')
}
})()
