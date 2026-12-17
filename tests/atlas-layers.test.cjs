const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const root = path.join(__dirname,'../apps/nextcloud_anatomy_atlas')
const read = file => fs.readFileSync(path.join(root,file),'utf8')
const js = read('js/layers.js')
const env = {window:{}}
vm.runInNewContext(js,env)
let frame
const canvas = { width:8, getContext:()=>({
    createImageData:()=>({data:new Uint8ClampedArray(8*8*4)}),
    putImageData:p=>{frame=p.data}
})}
const painter=env.layerPainter(canvas)
function part(z,color,alpha=1) {
    return {alpha,group:{color},draw(){
        painter.scene.depth.fill(-Infinity)
        painter.scene.depth[1]=z
        painter.scene.pixels.data[4]=255
    }}
}
const outer=part(2,[255,0,0]),inner=part(1,[0,0,255])
function check(parts,id,rgba) {
    painter.paint(parts,0,0,1)
    assert.equal(painter.hits[1],id)
    assert.equal(painter.hits[0],-1)
    assert.deepEqual(Array.from(frame.slice(4,8)),rgba)
}
check([inner,outer],1,[255,0,0,255])
outer.alpha=.5
check([inner,outer],1,[128,0,128,255])
check([outer,inner],0,[128,0,128,255])
assert.equal(painter.hit(1,[outer,inner],false),0)
assert.equal(painter.hit(1,[outer,inner],true),1)
const middle=part(1.5,[0,255,0],.4)
painter.paint([outer,middle,inner],0,0,1)
assert.equal(painter.hit(1,[outer,middle,inner],true),2)
assert.equal(painter.hit(0,[outer,middle,inner],true),-1)
inner.group.hidden=true
painter.paint([outer,middle,inner],0,0,1)
assert.equal(painter.hit(1,[outer,middle,inner],true),-1)
inner.group.hidden=false
outer.hidden=true
check([outer,inner],1,[0,0,255,255])
outer.hidden=false
outer.group.hidden=true
check([outer,inner],1,[0,0,255,255])
outer.group.hidden=false
outer.alpha=0
check([outer,inner],1,[0,0,255,255])
inner.hidden=true
check([outer,inner],-1,[0,0,0,0])
const preset=js.split('const preset = {')[1].split('const parts =')[0]
const ids=[...preset.matchAll(/FJ\d+M?/g)].map(m=>m[0])
assert.equal(new Set(ids).size,17)
const manifests=['thorax','trunk'].map(dir=>read('third_party/bodyparts3d-43/'+dir+'/manifest.tsv')).join('\n')
for(const id of ids) assert(manifests.includes('meshes/'+id+'_'),id)
console.log('PASS depth, opacity, picking, hidden structures, hidden systems and 17 preset IDs')
