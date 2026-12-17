const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const read=file=>fs.readFileSync(__dirname+'/../'+file,'utf8')
const root='apps/nextcloud_anatomy_atlas/'
const mapping=dir=>read(dir+'lib/Service/ExerciseData.php').split('const STRUCTURES = [')[1].split('];')[0]
const source=mapping('')
assert.equal(source,mapping('apps/nextcloud_exercise_atlas/'))
const rows=[...source.matchAll(/'([^']+)' => \['([^']+)', '([^']+)'\]/g)]
assert.equal(rows.length,38)
const models=new Map()
for(const dir of ['','collection/','hands/','skull/','extras/','spine/']){
 for(const line of read(root+'third_party/bodyparts3d-43/'+dir+'manifest.tsv').trim().split('\n').slice(1)){
  const fields=line.split('\t')
  models.set(fields[6].split('/').pop().split('_')[0],fields[2])
 }
}
const env={window:{}}
vm.runInNewContext(read(root+'js/layers.js'),env)
const all=new Set()
for(const [,slug,label,ids] of rows){
 const side=slug.endsWith('-left')?'left':'right'
 const selection=env.atlasStructureSelection('#structures='+ids,models)
 assert.equal(selection.missing.length,0,slug)
 assert.equal(selection.ids.length,ids.split(',').length)
 assert.equal(label.includes('widok kostny'),selection.ids.length>1)
 for(const id of selection.ids){
  all.add(id)
  const name=models.get(id).toLowerCase()
  assert(['sacrum','mandible'].includes(name)||name.includes(side),slug+' '+id+' '+name)
 }
}
const safe=env.atlasStructureSelection('#structures=FJ3259,FJ3259,../bad,FJ0000',models)
assert.deepEqual([...safe.ids],['FJ3259'])
assert.deepEqual([...safe.missing],['FJ0000'])
console.log(rows.length+' lateral associations, '+all.size+' unique models')
