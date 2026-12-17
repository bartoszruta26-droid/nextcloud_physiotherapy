const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = (file, app='anatomy') => fs.readFileSync(path.join(__dirname, '../apps/nextcloud_'+app+'_atlas', file), 'utf8')
function mapping(app, key) {
    const source = read('lib/Service/MuscleLinks.php', app).split(key + ' = [')[1].split('];')[0]
    return Object.fromEntries([...source.matchAll(/'([^']+)' => '([^']+)'/g)].map(m=>m.slice(1)))
}
const labels = mapping('anatomy','LABELS')
assert.deepEqual(labels,mapping('exercise','LABELS'))
assert.equal(Object.keys(labels).length,105)
const models = mapping('anatomy','MODELS')
const manifest = read('third_party/bodyparts3d-43/muscles/manifest.tsv').trim().split('\n').slice(1)
const names = new Map(manifest.map(line=>{
    const row=line.split('\t')
    return [row[6].split('/')[1].split('_')[0],row[2]]
}))
for (const line of read('third_party/bodyparts3d-43/muscle-packs/manifest.tsv').trim().split('\n').slice(1)) {
    const row=line.split('\t')
    names.set(row[1],row[3])
}
assert.equal(Object.keys(models).length,236)
const polish=mapping('exercise','POLISH')
for (const file of ['../js/atlas-bridge.js','../apps/nextcloud_patients/js/care-links.js']) {
    const bridge=JSON.parse(fs.readFileSync(path.join(__dirname,file),'utf8').split('const labels = ')[1].split('};')[0]+'}')
    for(const [id,en] of Object.entries(labels)) assert.deepEqual(bridge[id],[en,polish[id]])
}
for (const [id,slug] of Object.entries(models)) {
    assert(names.get(id).toLowerCase().endsWith(' '+labels[slug].toLowerCase()), id)
}
const source = read('js/models.js')
for (const [slug,label] of Object.entries(labels)) {
    assert(read('lib/Service/AnatomyCatalogue.php').includes("'"+label+"'=>'Musculus "))
    const options = [...names].map(([value,text])=>({value,text,dataset:{
        muscle: models[value], exercises: models[value] ? '?muscle='+models[value] : ''
    }}))
    const select = {
        options, replaceChildren(...items){this.selectedOptions=items},
        get length(){return this.selectedOptions.length},
        get value(){return this.selectedOptions[0]?.value || ''}
    }
    const el = {select, '[type=search]':{value:''}}
    const root = {dataset:{muscle:slug}, querySelector:q=>el[q]??={}}
    vm.runInNewContext(source,{document:{querySelector:()=>root},cancelAnimationFrame(){}})
    const expected = options.filter(o=>o.text.toLowerCase().endsWith(' '+label.toLowerCase()))
    assert.deepEqual(select.selectedOptions,expected)
    if (slug==='latissimus-dorsi') {
        assert(el['[data-load]'].disabled && el['a[data-exercises]'].hidden)
    } else {
        assert(select.length>=2)
        assert.equal(el['a[data-exercises]'].href,'?muscle='+slug)
    }
    el['[data-all]'].onclick()
    assert.equal(select.length,300)
}
console.log('Verified 105 muscle links and '+Object.keys(models).length+' model IDs')
const env={window:{}}
vm.runInNewContext(read('js/layers.js'),env)
const allOptions=new Map(Object.entries(models).map(([id,muscle])=>[id,{dataset:{muscle}}]))
const mixed=env.atlasMuscleSelection('#muscles=sartorius,biceps-femoris,sartorius,latissimus-dorsi,<bad>',allOptions)
assert.equal(mixed.ids.length,6)
assert.equal(new Set(mixed.ids).size,6)
assert.deepEqual([...mixed.missing],['latissimus-dorsi'])
assert.equal(env.atlasMuscleSelection('#muscles='+Object.keys(labels).join(','),allOptions).ids.length,236)
