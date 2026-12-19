const test=require('node:test')
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../apps/nextcloud_anatomy_atlas/js/models.js'),'utf8')
const {meshStats,renderer}=require('node:vm').runInNewContext(src.slice(0,src.indexOf('    function init()'))+'return {meshStats,renderer}})()')
const v=[0,0,0,1,0,0,0,1,0,0,0,1], f=[0,2,1,0,1,3,1,2,3,2,0,3]
test('translated tetrahedron area and volume',()=>{
 for(const offset of [0,1e6]){
  const r=meshStats(v.map(x=>x+offset),f)
  assert.equal(r.volume,1/6)
  assert.ok(Math.abs(r.area-(3+Math.sqrt(3))/2)<1e-10)
 }
})
test('reject open, reversed, degenerate, repeated and disconnected surfaces',()=>{
 for(const faces of [f.slice(3),[0,1,2,...f.slice(3)],f.concat([0,0,1]),f.concat(f)])
  assert.equal(meshStats(v,faces).volume,null)
 assert.equal(meshStats(v.concat(v.map(x=>x+2)),f.concat(f.map(i=>i+4))).volume,null)
 assert.equal(meshStats(v,[0,1,99]),null)
})
test('renderer reuses the saved preview',()=>{
 const canvas={width:4,getContext:()=>({createImageData:()=>({data:new Uint8Array(64)})})}
 const preview={faces:new Uint32Array(f),points:new Float32Array(v)}
 const draw=renderer(canvas,v,f,null,undefined,preview)
 assert.equal(draw.previewTriangles(),4)
 assert.equal(draw.cachedPreview(),preview)
})
