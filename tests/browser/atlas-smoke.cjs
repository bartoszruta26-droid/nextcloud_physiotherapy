// Run with Playwright and Chromium. Serve local manifest assets without a Nextcloud instance.
const {chromium}=require('playwright')
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
const root=__dirname+'/../../apps/nextcloud_anatomy_atlas/'
const read=p=>fs.readFileSync(root+p,'utf8')
const dirs=[...read('lib/Service/ModelLibrary.php').split('private const GROUPS = [')[1].split('];')[0].matchAll(/'([^']*)' => '([^']+)'/g)]
const assets=new Map()
let options=''
for(const [,dir,group] of dirs){
 const base=root+'third_party/bodyparts3d-43/'+dir
 for(const line of fs.readFileSync(base+'manifest.tsv','utf8').trim().split(/\r?\n/).slice(1)){
  const f=line.split('\t'), glb=dir==='muscle-packs/'
  const id=glb?f[1]:f[6].split('/').pop().split('_')[0]
  options+='<option value="'+id+'">'+(f[10]||group)+' · '+f[glb?3:2]+' · '+f[glb?2:1]+' · '+id+'</option>'
  assets.set(id,()=>{
   const data=fs.readFileSync(base+f[0]+(glb?'.glb':''))
   return f[10]?zlib.gunzipSync(data.subarray(+f[7],+f[7]+ +f[8])):data
  })
 }
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--enable-unsafe-swiftshader']})
 try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.route('https://atlas.test/**',route=>route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},body:assets.get(route.request().url().split('/').pop())()}))
  const html=read('templates/models.php').split('<section ')[1].replace(/<\?php foreach[^]*?endforeach; \?>/,options).replace(/<\?php[^]*?\?>/g,'').replace('data-url=""','data-url="https://atlas.test/MODELID"')
  await page.setContent('<section '+html)
  for(const name of ['gpu','systems','layers','models']) await page.addScriptTag({content:read('js/'+name+'.js')})
  await page.selectOption('[data-system-filter]','Limfatyczny')
  assert.equal(await page.locator('#bp-view > select > option').count(),3)
  await page.selectOption('[data-system-filter]','')
  await page.click('#bp-layers summary')
  await page.click('[data-skeleton]')
  await page.waitForFunction(()=>document.querySelector('[data-engine]').textContent==='WebGL 2',null,{timeout:15000})
  const status=await page.textContent('#bp-layers output')
  console.log(status)
  assert(!status.includes('Błąd'))
  assert(await page.locator('#bp-layers select option').count()>200)
  const hit=await page.evaluate(()=>{
   const c=document.querySelector('#bp-layers canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   for(let p=0;p<d.length;p+=4) if(d[p+3])return {x:(p/4)%c.width+.5,y:Math.floor(p/4/c.width)+.5}
  })
  assert(hit)
  await page.locator('#bp-layers canvas').click({position:hit})
  await page.locator('[data-alpha]').evaluate(e=>{e.value=50;e.dispatchEvent(new Event('input'))})
  await page.waitForFunction(()=>document.querySelector('[data-engine]').textContent==='WebGL 2')
  await page.click('[data-hide]')
  await page.waitForFunction(()=>document.querySelector('[data-engine]').textContent==='WebGL 2')
  await page.click('[data-restore]')
  assert.deepEqual(errors,[])
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
