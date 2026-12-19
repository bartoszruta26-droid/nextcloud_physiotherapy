const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_patients/js/motion-review.js'),'utf8')
const metrics=vm.runInNewContext(src.slice(0,src.indexOf(' const root='))+' return metrics;})()')
const a={x:0,y:0},b={x:3,y:4}
test('image measurements and calibration',()=>{
 assert.equal(metrics([a,b]).length,5)
 assert.equal(metrics([a,b],2).length,10)
 assert.equal(metrics([a,b,{x:7,y:1}]).angle,90)
 assert.equal(metrics([a,a]),null)
 assert.equal(metrics([a,b,b]),null)
})
test('vertical axis points up',()=>assert.equal(metrics([a,{x:0,y:-1}]).slope,90))

function localMedia(){
 const root=element('details'),revoked=[],events=[]
 function element(tag){return {tag,children:[],style:{},textContent:'',value:'',
  append(node){this.children.push(node)},replaceChildren(){this.children=[]},setAttribute(){},
  get childElementCount(){return this.children.length}}}
 const env={document:{getElementById:()=>root,createElement:element},
  URL:{createObjectURL(){const url='blob:fixture-'+events.length;events.push(url);return url},revokeObjectURL(url){revoked.push(url)}}}
 vm.runInNewContext(src,env)
 const pane=root.children[0].children[0],input=pane.children[1].children[0],player=pane.children[2],status=pane.children[3]
 const select=(type,name='fixture.webm')=>{input.value=name;input.files=[{type}];input.onchange();return player.children[0]}
 return {input,player,status,select,revoked,events}
}
test('a failed local read resets the picker so the same file can be selected again',()=>{
 const f=localMedia()
 f.select('video/webm').onerror()
 assert.equal(f.input.value,'')
 assert.equal(f.status.textContent,'Błąd odczytu.')
 assert.deepEqual(f.revoked,['blob:fixture-0'])
 assert.equal(f.player.children.length,0)
 const retried=f.select('video/webm')
 assert.equal(retried.src,'blob:fixture-1')
})
test('an unsupported local file clears the picker without allocating a URL',()=>{
 const f=localMedia()
 f.select('text/plain','fixture.txt')
 assert.equal(f.input.value,'')
 assert.equal(f.status.textContent,'Nieobsługiwany format.')
 assert.deepEqual(f.events,[])
})
test('an error from an older local preview leaves the latest selection intact',()=>{
 const f=localMedia(),old=f.select('video/webm','first.webm'),current=f.select('video/mp4','second.mp4')
 old.onerror()
 assert.equal(f.input.value,'second.mp4')
 assert.equal(f.player.children[0],current)
 assert.equal(f.status.textContent,'')
 assert.deepEqual(f.revoked,['blob:fixture-0'])
})
