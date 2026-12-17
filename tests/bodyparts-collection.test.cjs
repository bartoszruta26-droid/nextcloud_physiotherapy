const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const crypto = require('node:crypto')
const zlib = require('node:zlib')
const vm = require('node:vm')
const root = path.join(__dirname, '../apps/nextcloud_anatomy_atlas')
const dir = path.join(root, 'third_party/bodyparts3d-43')
const src = fs.readFileSync(path.join(root, 'js/models.js'), 'utf8')
const {decode, renderer} = vm.runInNewContext(src.slice(0,src.indexOf('    function init()'))+'return {decode, renderer}})()', {TextDecoder})
const hash = data => crypto.createHash('sha256').update(data).digest('hex')
const ids = new Set()
const rows = group => fs.readFileSync(path.join(dir,group,'manifest.tsv'),'utf8').trim().split('\n').slice(1).map(line=>line.split('\t'))
for (const group of ['', 'extras','trunk','muscles','hands','feet','skull','thorax','spine','muscle-packs']) {
    for (const row of rows(group)) ids.add(path.basename(row[6]).split('_')[0])
}
assert.equal(ids.size,589)
const canvas = { width:64, getContext:()=>({
    createImageData:()=>({data:new Uint8ClampedArray(64*64*4)}),
    putImageData:()=>{}
}) }
let pack, previous, cursor=0
const checksums=[]
for (const [file,fma,name,vertices,triangles,sha,source,start,length,size,group] of rows('collection')) {
    const id = path.basename(source).split('_')[0]
    assert.match(id,/^FJ\d+M?$/)
    assert.match(file,/^\d{3}\.bin$/)
    assert(!ids.has(id),id)
    ids.add(id)
    assert(source.endsWith('_'+fma+'_'+name+'.obj') && group)
    if (previous !== file) {
        if (pack) assert.equal(cursor,pack.length)
        pack=fs.readFileSync(path.join(dir,'collection',file))
        checksums.push(hash(pack)+'  '+file)
        previous=file
        cursor=0
    }
    assert.equal(cursor,+start)
    cursor+=Number(length)
    assert(cursor<=pack.length && +length<=8388608 && +size<=16777216)
    const data=zlib.gunzipSync(pack.subarray(+start,cursor),{maxOutputLength:+size})
    assert.equal(data.length,+size)
    assert.equal(hash(data),sha)
    const [positions,faces]=decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),id)
    assert.equal(positions.length,Number(vertices)*3,id)
    assert.equal(faces.length,Number(triangles)*3,id)
    assert(positions.every(Number.isFinite),id)
    renderer(canvas,positions,faces)(0.3,0.2,1)
}
assert.equal(cursor,pack.length)
assert.equal(checksums.join('\n')+'\n',fs.readFileSync(path.join(dir,'collection','SHA256SUMS'),'utf8'))
assert.equal(ids.size,3210)
console.log('Verified 3210 distinct FJ IDs and rendered all 2621 additional meshes')
