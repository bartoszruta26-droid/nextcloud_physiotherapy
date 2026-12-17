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
