const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const root=__dirname+'/../apps/nextcloud_anatomy_atlas/'
const read=p=>fs.readFileSync(root+p,'utf8')
const env={window:{}}
vm.runInNewContext(read('js/systems.js'),env)
const layers=read('js/layers.js')
const dirs=[...read('lib/Service/ModelLibrary.php').split('private const GROUPS = [')[1].split('];')[0].matchAll(/'([^']*)' => '([^']+)'/g)]
const models=new Map(),counts={},unknown=[]
let reviewed=0
for(const [,dir,group] of dirs){
 for(const line of read('third_party/bodyparts3d-43/'+dir+'manifest.tsv').trim().split(/\r?\n/).slice(1)){
  const fields=line.split('\t')
  const packed=dir==='muscle-packs/'
  const name=fields[packed?3:2]
  const id=packed?fields[1]:fields[6].split('/').pop().split('_')[0]
  const region=dir==='collection/'?fields[10]:group
  if(region==='Pozostałe')reviewed++
  const system=env.window.atlasSystem(region,name)
  if(system==='Pozostałe'||!layers.includes("['"+system+"',["))unknown.push([id,name,system])
  assert(!models.has(id),id)
  models.set(id,system)
  counts[system]=(counts[system]||0)+1
 }
}
console.log(counts,unknown.slice(0,8))
assert.equal(models.size,3210)
assert.equal(reviewed,651)
assert.equal(unknown.length,0)
assert.equal(models.get('FJ2561'),'Limfatyczny')
assert.equal(models.get('FJ3145'),'Moczowy')
assert.equal(models.get('FJ4426'),'Nerwowy')
