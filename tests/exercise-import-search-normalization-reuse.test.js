/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const PhysioImport=require('../js/exercise-import.js');

test('search reuses normalized rows until a different file replaces the preview',async()=>{
 const nodes=new Map(),normalizations=[];
 const element=tagName=>({tagName,children:[],value:'',files:[],append(...children){this.children.push(...children);},
  replaceChildren(){this.children=[];},addEventListener(key,fn){this[key]=fn;}});
 const lookup=id=>{if(!nodes.has(id))nodes.set(id,element());return nodes.get(id);};
 const control=id=>lookup('physio-import-'+id);
 lookup('physio-app').dataset={api:'/offline-fixture'};
 const context=vm.createContext({
  document:{getElementById:lookup,createElement:element,createTextNode:text=>text},
  OC:{requestToken:'offline-fixture'},PhysioImport,normalizations,
  fetch:async()=>({ok:true,json:async()=>[]}),
 });
 vm.runInContext(
  'const oldNormalize=String.prototype.normalize; String.prototype.normalize=function(...args){' +
  'normalizations.push(String(this)); return oldNormalize.apply(this,args);};',context);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/import-ui.js'),'utf8'),context);
 const selectFile=async body=>{
  const data=new TextEncoder().encode('title,category,bodyRegion,equipment\n'+body);
  control('file').files=[{name:'fixture.csv',size:data.length,arrayBuffer:async()=>data.buffer}];
  await control('file').change();
 };
 const labels=()=>control('preview').children.filter(label=>label.tagName==='label').map(label=>label.children[1]);
 const find=value=>{control('search').value=value;control('search').input();return labels();};

 await selectFile('Żółty uchwyt,fitness,Łokieć,Piłka\nDruga próba,fitness,Stopa,Taśma');
 assert.equal(labels().length,2);
 assert.equal(normalizations.filter(value=>value.startsWith('Żółty uchwyt')).length,0);
 assert.deepEqual(find('zolty'),[' Żółty uchwyt – Łokieć']);
 assert.deepEqual(find('LOKIEC PIŁKA'),[' Żółty uchwyt – Łokieć']);
 assert.deepEqual(find('druga'),[' Druga próba – Stopa']);
 assert.equal(normalizations.filter(value=>value.startsWith('Żółty uchwyt')).length,1);
 assert.equal(normalizations.filter(value=>value.startsWith('Druga próba')).length,1);

 await selectFile('Żółty uchwyt,fitness,Bark,Hantle');
 assert.deepEqual(find('lokiec'),[]);
 assert.deepEqual(find('bark hantle'),[' Żółty uchwyt – Bark']);
 assert.equal(normalizations.filter(value=>value.startsWith('Żółty uchwyt')).length,2);
});
