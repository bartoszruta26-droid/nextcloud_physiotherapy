const fs = require('node:fs')
const path = require('node:path')
const root = process.argv[2]
const factory = require(path.resolve(process.argv[3]))
async function verify() {
  const d = await factory({})
  const catalog = []
  const decoder = new d.Decoder()
  for (const name of ['skeletal','muscular','joints','visceral','cardiovascular','lymphatic','nervous']) {
    const data = fs.readFileSync(path.join(root, name+'.glb'))
    const end = 20 + data.readUInt32LE(12)
    const gltf = JSON.parse(data.toString('utf8',20,end))
    function visit(id) {
      const node = gltf.nodes[id]
      if (node.mesh !== undefined) {
        const mesh = gltf.meshes[node.mesh]
        catalog.push([name,id,node.name || mesh.name || ('#'+id),mesh.name || ''])
      }
      for (const child of node.children || []) visit(child)
    }
    const before = catalog.length
    for (const id of gltf.scenes[gltf.scene ?? 0].nodes) visit(id)
    if (catalog.length === before) throw Error('Empty scene '+name)
    let count = 0
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      const ext = primitive.extensions?.KHR_draco_mesh_compression
      if (!ext) continue
      const view = gltf.bufferViews[ext.bufferView]
      const start = end + 8 + (view.byteOffset || 0)
      const input = new d.DecoderBuffer(), output = new d.Mesh()
      try {
        input.Init(new Int8Array(data.buffer,data.byteOffset+start,view.byteLength),view.byteLength)
        const status = decoder.DecodeBufferToMesh(input,output)
        if (!status.ok() || !output.num_faces() ||
            output.num_points() !== gltf.accessors[primitive.attributes.POSITION].count ||
            (primitive.indices !== undefined && output.num_faces()*3 !== gltf.accessors[primitive.indices].count))
          throw Error(name+' invalid mesh '+count)
        count++
      } finally { d.destroy(output); d.destroy(input) }
    }
    if (!count) throw Error(name+' missing geometry')
    console.log(name, count, 'decoded Draco primitives')
  }
  d.destroy(decoder)
  fs.writeFileSync(path.join(root,'structures.json'),JSON.stringify(catalog))
  console.log('Indexed Z-Anatomy nodes', catalog.length)
}
verify().catch(error => {console.error(error);process.exitCode=1})
