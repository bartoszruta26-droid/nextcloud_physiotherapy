const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const test=require('node:test')

test('WebGL picking preserves source indices, limits fragments and restores the viewport on errors',()=>{
 let uploads=0,deletes=0
 let clipped=false,draws=0,fail=false,red
 const gl=new Proxy({
  createBuffer:()=>({}),bufferData(){uploads++},deleteBuffer(){deletes++},
  SCISSOR_TEST:1,NO_ERROR:0,getError:()=>0,isContextLost:()=>false,
  getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,key)=>key,
  enable(key){if(key===1)clipped=true},
  disable(key){if(key===1)clipped=false},
  scissor(...args){assert.deepEqual(args,[4,13,1,1])},
  uniform3fv(key,value){if(key==='color')red=Math.round(value[0]*255)},
  drawElements(){assert(clipped);draws++;if(fail)throw Error('draw')},
  readPixels(x,y,w,h,format,type,pixel){pixel[0]=red}
 },{get:(obj,key)=>obj[key]??(()=>{})})
 const env={window:{},document:{createElement:()=>({getContext:()=>gl})}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/gpu.js'),'utf8'),env)
 const gpu=env.window.atlasGPU({width:20,height:20,getContext:()=>({})})
 const parts=[.5,1,0].map(alpha=>({alpha,group:{},mesh:[new Float32Array(9),new Uint16Array(3)]}))
 parts[0].mesh=parts[1].mesh
 const hit=through=>gpu.hit(4,6,through,parts,{min:[0,0,0],max:[1,1,1]},0,0,1)
 assert.equal(hit(true),1)
 assert.equal(draws,1)
 assert(!clipped)
 hit(false)
 assert.equal(draws,3)
 assert.equal(uploads,2)
 parts[1].hidden=true
 assert.equal(hit(false),0)
 parts[1].hidden=false
 fail=true
 assert.throws(()=>hit(true),/draw/)
 gpu.clear()
 gpu.clear()
 assert.equal(deletes,2)
 assert(!clipped)
})

test('visible frames switch between opaque, single and multiple translucent layers',()=>{
 const seeds=[],colors=[]
 const gl=new Proxy({
  createBuffer:()=>({}),
  NO_ERROR:0,getError:()=>0,isContextLost:()=>false,
  getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,key)=>key,
  uniform1f(key,v){if(key==='seed')seeds.push(v)},
  uniform3fv(key,v){if(key==='color')colors.push(v)}
 },{get:(obj,key)=>obj[key]??(()=>{})})
 const env={window:{},document:{createElement:()=>({getContext:()=>gl})}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/gpu.js'),'utf8'),env)
 const gpu=env.window.atlasGPU({width:20,height:20,getContext:()=>({clearRect(){},drawImage(){}})})
 const group={color:[255,0,0]}
 const parts=[1,1].map(alpha=>({alpha,group,mesh:[new Float32Array(9),new Uint16Array(3)]}))
 const frame=()=>{
  seeds.length=0
  gpu.draw(parts,{min:[0,0,0],max:[1,1,1]},0,0,1)
  return seeds
 }
 assert.deepEqual(frame(),[0,0])
 parts[0].alpha=.4
 assert.deepEqual(frame(),[0,0,0])
 parts[1].alpha=.3
 assert.deepEqual(frame(),[1,2])
 parts[0].hidden=true
 assert.deepEqual(frame(),[0,0])
 assert(colors.every(v=>v===colors[0]))
})

test('3210 structures retain original pick IDs across rotation, zoom and layer changes',()=>{
 let draws=0, uploads=0, code=0
 const gl=new Proxy({
  createBuffer:()=>({}),
  NO_ERROR:0,getError:()=>0,isContextLost:()=>false,
  getShaderParameter:()=>true,getProgramParameter:()=>true,getUniformLocation:(_,key)=>key,
  uniform3fv(key,c){if(key==='color')code=Math.round(c[0]*255)+256*Math.round(c[1]*255)},
  bufferData(){uploads++},drawElements(){draws++},
  readPixels(x,y,w,h,format,type,pixel){pixel[0]=code&255;pixel[1]=code>>8}
 },{get:(obj,key)=>obj[key]??(()=>{})})
 const env={window:{},document:{createElement:()=>({getContext:()=>gl})}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/gpu.js'),'utf8'),env)
 const gpu=env.window.atlasGPU({width:200,height:100,getContext:()=>({clearRect(){},drawImage(){}})})
 const scene={min:[-1,-1,-1],max:[1,1,1]}
 const parts=Array.from({length:3210},(_,i)=>{
  const x=i===3209 ? .5 : -.5
  return {alpha:1,group:{color:[1,2,3]},mesh:[new Float32Array(9),new Uint16Array(3)],
   bounds:{min:[x-.01,.24,-.01],max:[x+.01,.26,.01]}}
 })
 function hit(x,y,yaw=0,pitch=0,through=false){
  draws=code=0
  return gpu.hit(x,y,through,parts,scene,yaw,pitch,1)
 }
 assert.equal(hit(142,39),3209)
 assert.equal(draws,1)
 assert.equal(uploads,2)
 assert.equal(hit(100,29,Math.PI/2,Math.PI/2),3209)
 assert.equal(draws,1)
 assert.equal(hit(100,50),-1)
 assert.equal(draws,0)
 parts[3209].alpha=.4
 assert.equal(hit(142,39,0,0,true),-1)
 assert.equal(hit(142,39),3209)
 parts[3209].group.hidden=true
 assert.equal(hit(142,39),-1)
 gpu.draw(parts,scene,0,0,3)
 assert.equal(draws,0)
 assert.equal(uploads,2)
})

test('projected box corners remain selectable at oblique camera angles',()=>{
 let draws=0
 const gl=new Proxy({
  createBuffer:()=>({}),
  NO_ERROR:0,getError:()=>0,isContextLost:()=>false,
  getShaderParameter:()=>true,getProgramParameter:()=>true,
  drawElements(){draws++}
 },{get:(obj,key)=>obj[key]??(()=>{})})
 const env={window:{},document:{createElement:()=>({getContext:()=>gl})}}
 vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/gpu.js'),'utf8'),env)
 const gpu=env.window.atlasGPU({width:800,height:400,getContext:()=>({})})
 const scene={min:[1,2,3],max:[3,4,5]}
 const bounds={min:[1.7,2.9,3.8],max:[2.1,3.4,4.2]}
 const parts=[{alpha:1,group:{},bounds,mesh:[new Float32Array(9),new Uint16Array(3)]}]
 for(let i=0;i<32;i++){
  const yaw=i*.43,pitch=i*.27
  for(const x of [-.3,.1])for(const y of [-.1,.4])for(const z of [-.2,.2]){
   const u=x*Math.cos(yaw)+z*Math.sin(yaw)
   const v=y*Math.cos(pitch)-(z*Math.cos(yaw)-x*Math.sin(yaw))*Math.sin(pitch)
   gpu.hit(Math.floor(400*(1+1.68*u)),Math.floor(200*(1-1.68*v)),false,parts,scene,yaw,pitch,2)
  }
 }
 assert.equal(draws,256)
})
