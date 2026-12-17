const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/care-links.js'),'utf8')
function setup(){
 const el={}, links=['physio','exercise','anatomy'].map(app=>({dataset:{app},href:'https://cloud.example/'+app}))
 const target={value:'Własny tekst',maxLength:2000,focus(){},dispatchEvent(){}}
 const form={elements:{kind:{value:'recommendation'}},querySelector:()=>target}
 const panel={dataset:{plans:'/plans'},querySelectorAll:()=>links,querySelector:q=>el[q]??={add(){},replaceChildren(...args){this.options=args}}}
 const env={Option:class{},Event:class{},URL,AbortController,OC:{requestToken:'token'},location:new URL('https://cloud.example/patients'),
  document:{getElementById:id=>id==='medical-form'?form:panel}}
 vm.runInNewContext(src,env)
 return {env,links,target,form,get:key=>el['[data-'+key+']']}
}
const response={ok:true,json:async()=>[{title:'Prywatny tytuł',revision:2,items:[{title:'Marsz',sets:2,notes:'Tajne',precautions:'Uwaga'}]}]}
test('care links transmit only the selected muscle',()=>{
 const {links,get}=setup()
 get('muscle').value='biceps-brachii'
 get('muscle').onchange()
 assert.deepEqual(links.map(l=>l.href.split('/').pop()),['physio#plan-muscle-biceps-brachii','exercise?muscle=biceps-brachii','anatomy?q=Biceps+brachii'])
})
test('late response cannot revive recommendations after patient switch',async()=>{
 const {env,get}=setup()
 let resolve
 env.fetch=()=>new Promise(done=>{resolve=done})
 const pending=get('load').onclick()
 env.PatientCareLinks.reset()
 resolve(response)
 await pending
 assert(get('plan').hidden)
 assert.equal(get('plan').options.length,0)
 assert(get('insert').disabled)
})
test('append to draft without truncation, duplicate click or private notes',async()=>{
 const {env,get,target}=setup()
 env.fetch=async()=>response
 await get('load').onclick()
 get('plan').selectedIndex=1
 get('plan').onchange()
 target.maxLength=14
 get('insert').onclick()
 assert.equal(target.value,'Własny tekst')
 target.maxLength=2000
 get('insert').onclick()
 get('insert').onclick()
 assert.equal(target.value,'Własny tekst\n1. Marsz · serie: 2 · Ostrożność: Uwaga')
})
test('versioned plan sources are unique, detachable and links exclude patient data',async()=>{
 const {env,get,target}=setup()
 const id='a'.repeat(32)
 env.fetch=async()=>({ok:true,json:async()=>[{...(await response.json())[0],id}]})
 await get('load').onclick()
 get('plan').selectedIndex=1
 for(let i=0;i<2;i++){
  get('plan').onchange()
  get('insert').onclick()
 }
 assert.deepEqual([...target.sourcePlans],[id+':2'])
 const nodes=[]
 env.document.createElement=()=>({})
 env.PatientCareLinks.showSources({append:n=>nodes.push(n)},[...target.sourcePlans,'bad:1'])
 assert.equal(nodes.length,1)
 assert.equal(nodes[0].href,'https://cloud.example/physio#plan-source-'+id+':2')
 assert.equal(nodes[0].rel,'noopener noreferrer')
 const text=target.value
 get('detach').onclick()
 assert.equal(target.sourcePlans,undefined)
 assert.equal(target.value,text)
})
