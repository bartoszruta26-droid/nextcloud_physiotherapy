/* SPDX-License-Identifier: MIT */
const test=require('node:test')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
function functions(path,start,end,names){
 const source=fs.readFileSync(require('node:path').join(__dirname,'..',path),'utf8')
 return vm.runInNewContext(source.slice(source.indexOf(start),source.indexOf(end))+';({'+names+'})')
}
test('surface coordinates, distances, angle and triangle area',()=>{
 const {surfacePoint,distance3,triangleMetrics}=functions('apps/nextcloud_anatomy_atlas/js/models.js','function surfacePoint','function renderer','surfacePoint,distance3,triangleMetrics')
 const a=[3,0,0], b=[0,0,0], c=[0,4,0]
 const point=surfacePoint([...a,...b,...c],[0,1,2],{face:0,m:0.25,n:0.5})
 assert.deepEqual([...point],[0.75,2,0])
 assert.equal(distance3(a,c),5)
 assert.equal(triangleMetrics(a,b,c).degrees,90)
 assert.equal(triangleMetrics(a,b,c).area,6)
 assert.equal(triangleMetrics(a,a,c),null)
})
test('calendar periods use calendar boundaries and preserve missing scores',()=>{
 const {previousStart,comparePeriods}=functions('apps/nextcloud_patients/js/therapy-history.js','function comparePeriods',' async function load(page','previousStart,comparePeriods')
 assert.equal(previousStart('2024-03-01','month'),'2024-02-01')
 assert.equal(previousStart('2024-01-01','week'),'2023-12-25')
 const values=[]
 const createElement=()=>({append(node){values.push(node.textContent)}})
 const source=comparePeriods.toString()
 const render=vm.runInNewContext('('+source+')',{add(parent,t,v){values.push(v);return createElement()}})
 const period={days:{'2024-02-01':{completed:1,interrupted:0}},meanPainChange:0,pairedPainCount:0}
 render({},period,{...period,pairedPainCount:1})
 const at=values.indexOf('Średnia zmiana bólu')
 assert.deepEqual(values.slice(at+1,at+4),['—','0','—'])
})
