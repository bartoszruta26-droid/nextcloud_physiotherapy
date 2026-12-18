const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const root = path.join(__dirname,'../apps/nextcloud_anatomy_atlas')
const dir = path.join(root,'third_party/bodyparts3d-43')
const src = fs.readFileSync(path.join(root,'js/models.js'),'utf8')
const {decode, renderer} = vm.runInNewContext(src.slice(0,src.indexOf('    function init()'))+'return {decode, renderer}})()', {TextDecoder})
const ids = new Set()
let painted = false
const canvas = { width:128, getContext: () => ({
    createImageData: () => ({data:new Uint8ClampedArray(128*128*4)}),
    putImageData: image => { painted = image.data.some(v => v > 0) }
})}
for (const group of ['', 'extras','trunk','muscles','hands','feet','skull','thorax','spine','muscle-packs']) {
    const rows = fs.readFileSync(path.join(dir,group,'manifest.tsv'),'utf8').trim().split('\n').slice(1)
    for (const row of rows) {
        const [file,,,,triangles,,source] = row.split('\t')
        const id = path.basename(source).split('_')[0]
        assert(!ids.has(id),id)
        ids.add(id)
        const data = fs.readFileSync(path.join(dir,group,file+(group==='muscle-packs'?'.glb':'')))
        const [vertices,faces] = decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),id)
        assert.equal(faces.length,Number(triangles)*3,id)
        painted = false
        renderer(canvas,vertices,faces)(0.3,0.2,1)
        assert(painted,id)
    }
}
assert.equal(ids.size,589)
console.log('Rendered all 589 parts')

// Exercise selection and failures without a running Nextcloud instance.
async function controls() {
    const options = [{value:'FJ3201',text:'Hyoid'}, {value:'FJ1383M',text:'Foot'}]
    const select = {
        options,
        replaceChildren(...items) { this.selectedOptions = items },
        get length() { return this.selectedOptions.length },
        get value() { return this.selectedOptions[0]?.value || '' },
        selectedOptions: options
    }
    const elements = { select, canvas }
    const root = { dataset:{url:'/models/MODELID'}, querySelector: key => elements[key] ??= {} }
    const files = { FJ3201:'extras/FJ3201.obj', FJ1383M:'muscle-packs/01.glb' }
    let pagehide, reads = 0
    const env = {
        addEventListener(name, fn) { if (name === 'pagehide') pagehide = fn },
        document: {querySelector: () => root}, TextDecoder, AbortController,
        requestAnimationFrame: fn => fn(), cancelAnimationFrame: () => {},
        fetch: async url => ({ok:true, arrayBuffer: async () => {
            reads++
            const bytes = fs.readFileSync(path.join(dir, files[url.split('/').pop()]))
            return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)
        }})
    }
    vm.runInNewContext(src,env)
    const search = elements['[type=search]'], open = elements['[data-load]']
    for (const option of options) {
        search.value = option.text.toLowerCase()
        search.oninput()
        assert.equal(select.length,1)
        painted = false
        await open.onclick()
        assert(painted && !canvas.hidden)
        assert.equal(elements['a[download]'].href, '/models/'+option.value)
        canvas.onkeydown({key:'ArrowRight',preventDefault(){}})
        elements['[data-reset]'].onclick()
    }
    assert.equal(reads, 2)
    for (const option of options) {
        search.value = option.text.toLowerCase()
        search.oninput()
        painted = false
        await open.onclick()
        assert(painted && !canvas.hidden)
    }
    assert.equal(reads, 2, 'OBJ and GLB should render from memory')
    pagehide()
    const working = env.fetch
    env.fetch = async () => ({ok:false})
    await open.onclick()
    assert(canvas.hidden && elements.output.textContent.includes('Nie udało'))
    env.fetch = working
    await open.onclick()
    assert.equal(reads, 3, 'failed loads must remain retryable')
    assert(!canvas.hidden)
    search.value = 'unmatched'
    search.oninput()
    assert(open.disabled)
    console.log('Verified controls and failed requests')
}
controls().catch(error => { console.error(error); process.exitCode = 1 })
