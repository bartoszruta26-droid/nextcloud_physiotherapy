const assert = require('node:assert/strict')
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
const root = path.join(__dirname, '../apps/nextcloud_anatomy_atlas/third_party/bodyparts3d-43/muscle-packs')
const read = file => fs.readFileSync(path.join(root, file))
const rows = read('manifest.tsv').toString().trim().split('\n').slice(1).map(row => row.split('\t'))
assert.equal(rows.length, 150)
assert.equal(new Set(rows.map(row => row[1])).size, 150)
assert.equal(new Set(rows.map(row => row[5])).size, 150)
const sums = []
const packs = [...new Set(rows.map(row => row[0]))].sort()
assert.equal(packs.length, 24)
for (const pack of packs) {
    const expected = pack.startsWith("13-") ? 1 : 10
    const file = pack + '.glb'
    const buf = read(file)
    sums.push(crypto.createHash('sha256').update(buf).digest('hex') + '  ' + file)
    assert.equal(buf.toString('ascii', 0, 4), 'glTF')
    assert.equal(buf.readUInt32LE(4), 2)
    assert.equal(buf.readUInt32LE(8), buf.length)
    const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)))
    assert.equal(gltf.nodes.length, expected)
    assert.equal(gltf.meshes.length, expected)
    assert.equal(gltf.scenes[gltf.scene].nodes.length, expected)
    assert(gltf.buffers.every(buffer => !buffer.uri))
    const parts = rows.filter(row => row[0] === pack)
    assert.equal(parts.length, expected)
    for (const [, id, fma, label, triangles, sha, source] of parts) {
        assert.match(sha, /^[a-f0-9]{64}$/)
        assert(source.startsWith('meshes/' + id + '_'))
        const node = gltf.nodes.find(n => n.name === id)
        assert.deepEqual(node.extras, { fma, label, mirrored: id.endsWith('M') })
        assert(node.scale.every(s => Math.abs(s - 0.001) < 1e-8))
        assert(!node.rotation)
        const primitives = gltf.meshes[node.mesh].primitives
        assert.equal(primitives.length, 1)
        assert.equal(gltf.accessors[primitives[0].indices].count, 3 * Number(triangles))
    }
}
assert.equal(read('SHA256SUMS').toString(), sums.join('\n') + '\n')
console.log('Verified 24 GLB files with 150 parts')
