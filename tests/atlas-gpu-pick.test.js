const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const test=require('node:test')

test('WebGL picking preserves source indices, limits fragments and restores the viewport on errors',()=>{
 let clipped=false,draws=0,fail=false,red
 const gl=new Proxy({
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
 const hit=through=>gpu.hit(4,6,through,parts,{min:[0,0,0],max:[1,1,1]},0,0,1)
 assert.equal(hit(true),1)
 assert.equal(draws,1)
 assert(!clipped)
 hit(false)
 assert.equal(draws,3)
 fail=true
 assert.throws(()=>hit(true),/draw/)
 assert(!clipped)
})
