const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_patients/js/motion-review.js'),'utf8')
const {cycles,summarize}=vm.runInNewContext(src.slice(0,src.indexOf(' const root='))+' return {cycles,summarize};})()')
test('partial and invalid cycles are excluded',()=>{
 for(const t of [[],[0,1],[0,1,1],[1,0,2],[0,NaN,2],[-1,0,1]])assert.equal(summarize(t),null)
})
test('consecutive cycles share contact and ignore a trailing lift',()=>{
 const t=[0,0.5,1,2.5,3,4]
 assert.equal(cycles(t)[1].start,1)
 const r=summarize(t)
 assert.equal(r.count,2)
 assert.equal(r.share,62.5)
 assert.equal(r.duration,1.5)
 assert.equal(r.support,1)
 assert.equal(r.swing,0.5)
})
