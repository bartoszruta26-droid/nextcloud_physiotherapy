/* SPDX-License-Identifier: MIT */
const test=require('node:test')
const vm=require('node:vm')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
class E {
 constructor(tag){this.tag=tag;this.children=[];this.open=this.isConnected=true}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(){this.children=[]}
 setAttribute(){}
 addEventListener(name,fn){this[name]=fn}
 flat(){return [this,...this.children.flatMap(n=>n.flat())]}
}
test('therapy periods, bilateral changes and full geometry after preview', async () => {
const context=vm.createContext({URLSearchParams,AbortController,OC:{}})
context.document={readyState:'loading',addEventListener(){},createElement:t=>new E(t)}
context.window=context
for(const file of ["js/therapy-report.js","apps/nextcloud_patients/js/measurement-sides.js","apps/nextcloud_anatomy_atlas/js/models.js"]){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context)
}
const {AtlasMesh,PatientMeasurementSides,PhysioTherapyReport}=context
const v=[],f=[]
for(let j=0;j<120;j++)for(let i=0;i<120;i++){
 let n=v.length/3;v.push(i,j,0)
 if(i*j)f.push(n-121,n-120,n,n-121,n,n-1)
}
let image
const draw=AtlasMesh.renderer({width:64,getContext:()=>({createImageData:()=>({data:new Uint8ClampedArray(16384)}),putImageData:p=>image=p.data.slice()})},v,f)
let n=draw.previewTriangles();assert(n>0&&n<f.length/3)
draw(0,0,1);let full=image;draw(0,0,1,null,true);draw(0,0,1);assert.deepEqual(image,full)
assert.deepEqual(draw(0,0,1,{pixel:2080},true),draw(0,0,1,{pixel:2080}))

const groups=['left','right'].map((side,i)=>({side,bodyRegion:'A',metric:'x',method:'y',unit:'mm',points:[1,2].map(d=>({date:'2026-01-0'+d,value:d*(i+1),sequence:d}))}))
const parent=new E()
PatientMeasurementSides(parent,groups[0],groups,(p,t,v)=>{let e=new E(t);p.append(e);e.textContent=v;return e})
assert.deepEqual(parent.flat().filter(x=>x.tag==='meter').map(x=>x.value),[0,0,1,2])

const root=new E()
PhysioTherapyReport.attach(root,{id:1},'api')
const statistics={sessions:4,completed:3,interrupted:1,pairedPainCount:2,exerciseCompletionRate:.5}
context.fetch=async()=>({ok:true,json:async()=>({statistics,periods:['a','b'].map(period=>({period,statistics}))})})
await root.flat().find(x=>x.tag==='form').submit({preventDefault(){}}).then(()=>{
 assert.equal(root.flat().filter(x=>x.tag==='meter').length,4)
 assert(root.flat().some(x=>x.textContent==='Raport pobrany.'))
 
})
})
