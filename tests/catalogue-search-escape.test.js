/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/catalogue.js'),'utf8');
const start=source.indexOf(' const changed='),end=source.indexOf(' function changePage(',start);

function fixture(value='bursztyn'){
 assert.ok(start>=0&&end>start);
 const handlers={}, snapshots=[];
 const search={value,addEventListener(key,fn){handlers[key]=fn;}};
 const make=value=>({value,addEventListener(){}});
 const filter=make('fitness'),region=make('Bark'),difficulty=make('beginner'),scope=make('own'),sort=make('recent');
 const equipment={...make(''),checked:true};
 const form={elements:{title:{value:'Fikcyjny szkic'}}};
 const context={pageIndex:2,search,filter,region,difficulty,scope,sort,equipment,form,area:'shoulder',
  render(){snapshots.push([search.value,filter.value,region.value,difficulty.value,scope.value,
   equipment.checked,sort.value,context.area,form.elements.title.value]);}};
 vm.runInNewContext(source.slice(start,end),context);
 assert.equal(typeof handlers.keydown,'function','the search field handles Escape locally');
 return {search,context, snapshots, press(extra={}){
  let prevented=false;
  handlers.keydown({key:'Escape',preventDefault(){prevented=true;},...extra});
  return prevented;
 }};
}

test('Escape clears only the local phrase and returns these filters to the first page',()=>{
 const f=fixture();
 assert.equal(f.press(),true);
 assert.equal(f.context.pageIndex,0);
 assert.deepEqual(f.snapshots,[['','fitness','Bark','beginner','own',true,'recent','shoulder','Fikcyjny szkic']]);
 assert.equal(f.press(),false);
 assert.equal(f.snapshots.length,1);
});

test('modified, composed, already handled and unrelated keys keep the search intact',()=>{
 for(const extra of [{defaultPrevented:true},{isComposing:true},{key:'Enter'}, {altKey:true},
  {ctrlKey:true},{metaKey:true},{shiftKey:true}]){
  const f=fixture();
  assert.equal(f.press(extra),false);
  assert.equal(f.search.value,'bursztyn');
  assert.equal(f.context.pageIndex,2);
  assert.deepEqual(f.snapshots,[]);
 }
});
