const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')

async function setup(connect=()=>{},models={}){
 const node=()=>({append(){}})
 const canvas={width:10,height:10,getContext:()=>({putImageData(){},createImageData:()=>({data:[]})})}
 const picker={add(){},replaceChildren(){this.selectedIndex=-1}}
 const box={canvas,select:picker,querySelector(k){return this[k]??=node()},querySelectorAll:()=>[]}
 const options=['Mięśniowy','Mięśniowy','Nerwowy'].map((system,i)=>({
  text:'Model · Test '+i,value:String(i),dataset:{system,muscle:i<2?'test':''}
 }))
 const root={querySelector:()=>({options}),dataset:{url:'MODELID',planModels:JSON.stringify(models)}}
 let parts
 const env={window:{atlasGPU:()=>({draw(list){parts=list},clear(){}})},
  document:{querySelector:()=>box,createElement:node},Option:class{},AbortController,
  requestAnimationFrame:fn=>fn(),cancelAnimationFrame(){},
  fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})}
 vm.runInNewContext(fs.readFileSync(require.resolve('../apps/nextcloud_anatomy_atlas/js/layers.js'),'utf8'),{...env,setTimeout,clearTimeout})
 env.window.AtlasLayers(root,()=>[[0,0,0,1,1,1],[0,1,0]],null,connect)
 const control=name=>box['[data-'+name+']']
 const click=name=>control(name).onclick()
 await click('body')
 return {parts,picker,click,control}
}

test('whole system extends selection once and one undo reverses a slider gesture',async()=>{
 const {parts,picker,click,control}=await setup()
 click('mark')
 picker.selectedIndex=0
 click('mark-system')
 click('mark-system')
 assert.equal(control('mark-count').textContent,'Zaznaczono: 3')
 const slider=control('mark-alpha')
 for(const value of [20,45,80])slider.oninput({target:{value}})
 slider.onchange()
 assert(parts.every(p=>Math.abs(p.alpha-.2)<1e-8))
 click('mark-hide')
 click('layer-undo')
 assert(parts.every(p=>!p.hidden && Math.abs(p.alpha-.2)<1e-8))
 click('layer-undo')
 assert(parts.every(p=>p.alpha===1))
 assert(control('layer-undo').disabled)
})

test('restore reveals hidden system and undo restores checkboxes and isolation',async()=>{
 const {parts,picker,click,control}=await setup()
 click('solo-system')
 picker.selectedIndex=0
 picker.onchange()
 assert.equal(control('hide').textContent,'Przywróć')
 click('hide')
 assert(parts[0].group.check.checked && !parts[0].group.hidden)
 click('layer-undo')
 assert(!parts[0].group.check.checked && parts[0].group.hidden)
 click('layer-undo')
 assert(parts.every(p=>!p.group.hidden))
 for(let i=0;i<24;i++)click('hide')
 for(let i=0;i<20;i++)click('layer-undo')
 assert(control('layer-undo').disabled)
 click('solo')
 click('empty')
 assert(control('layer-undo').disabled)
})

test('only complete model sets accompany marked muscles',async()=>{
 const calls=[]
 const {picker,click}=await setup((...args)=>{if(args.length===4)calls.push(args)}, {'joint-left':'0,2','joint-right':'1,3'})
 click('mark')
 assert.equal(calls.at(-1)[3],'')
 picker.selectedIndex=0
 click('mark')
 assert.equal(calls.at(-1)[1],'test')
 assert.equal(calls.at(-1)[3],'joint-left')
 click('unmark')
 assert.equal(calls.at(-1)[3],'')
})
