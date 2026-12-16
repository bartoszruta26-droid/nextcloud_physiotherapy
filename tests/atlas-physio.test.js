/* SPDX-License-Identifier: MIT */
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const filter=require('../js/catalogue-filter.js');
const code=fs.readFileSync(require.resolve('../js/catalogue.js'),'utf8');
function node(){
 return {dataset:{},value:'',options:[],addEventListener(k,f){this[k]=f;},
  append(child){this.options.push(child);},replaceChildren(){this.options=[];},
  setAttribute(k,v){this[k]=v;}};
}
for(const [hash,area,count] of [['#physio-area-arm','arm',1],['#physio-area-torso','torso',1],
 ['#physio-area-arm&extra','',3],['#other','',3]]){
 test('atlas entry '+hash,async()=>{
  const nodes=new Map();
  function get(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);}
  const buttons=['arm','torso'].map(area=>({...node(),dataset:{area}}));
  get('physio-atlas').querySelectorAll=s=>s.startsWith('button')?buttons:[];
  let replaced='';
  vm.runInNewContext(code,{document:{getElementById:get,createElement:node},
   location:{hash,pathname:'/catalogue',search:'?lang=pl'},history:{replaceState(a,b,url){replaced=url;}},
   PhysioCatalogueFilter:filter,OC:{},fetch:async()=>({ok:true,json:async()=>['łokieć','plecy','stopa'].map(bodyRegion=>({title:bodyRegion,bodyRegion}))})});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(get('physio-list').options.length,count);
  assert.equal(Boolean(get('physio-atlas').open),Boolean(area));
  assert.equal(replaced,area?'/catalogue?lang=pl':'');
  if(area)assert.equal(buttons.find(b=>b.dataset.area===area)['aria-pressed'],'true');
  get('physio-catalogue-reset').click();
  assert.equal(get('physio-list').options.length,3);
  assert.ok(buttons.every(b=>b['aria-pressed']==='false'));
 });
}
test('Polish atlas labels work without matching longer unrelated descriptions',()=>{
 for(const term of ['Grzbiet','  GRZBIET ','głowa / grzbiet'])assert.ok(filter.matchesArea(term,'torso'),term);
 for(const term of ['ramiona','łokcie','przedramiona','nadgarstki','dłonie'])assert.ok(filter.matchesArea(term,'arm'),term);
 assert.equal(filter.matchesArea('grzbiet dłoni','torso'),false);
 assert.equal(filter.matchesArea('grzbiet stopy','torso'),false);
 assert.equal(filter.matchesArea('barki','arm'),false);
});
