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
