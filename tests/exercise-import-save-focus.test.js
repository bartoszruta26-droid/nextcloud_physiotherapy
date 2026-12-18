/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const vm=require('node:vm');
const PhysioImport=require('../js/exercise-import.js');
const source=readFileSync(path.join(__dirname,'../js/import-ui.js'),'utf8');

async function run({fails=false,moved=false,startsOnSave=true}={}){
 const body={},nodes=new Map(),elsewhere={};
 let active=body;
 function node(){
  return {children:[],value:'',files:[], append(...v){this.children.push(...v);},
   replaceChildren(){this.children=[];}, focus(){active=this;},
   addEventListener(name,fn){this[name]=fn;},
   set disabled(value){this.off=value;if(value&&active===this)active=body;},
   get disabled(){return this.off;}};
 }
 function get(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);}
 const control=id=>get('physio-import-'+id);
 get('physio-app').dataset={api:'/fixture'};
 vm.runInNewContext(source,{
  document:{body,get activeElement(){return active;},getElementById:get,createElement:node,createTextNode:text=>text},
  OC:{requestToken:'fixture'},PhysioImport,confirm:()=>true,
  fetch:async (_url,{method})=>{
   if(method==='POST'&&moved)active=elsewhere;
   if(method==='POST'&&fails)return {ok:false,status:503};
   return {ok:true,json:async()=>[]};
  }
 });
 const bytes=new TextEncoder().encode('title,category\nPróba,fitness');
 control('file').files=[{name:'fixture.csv',size:bytes.length,arrayBuffer:async()=>bytes.buffer}];
 await control('file').change();
 const check=control('preview').children[0].children[0];check.checked=true;check.change();
 if(startsOnSave)control('save').focus();
 await control('save').click();
 return {active,save:control('save'),search:control('search'),elsewhere,body};
}

test('save restores focus to search after success leaves save disabled',async()=>{
 const h=await run();assert.equal(h.save.disabled,true);assert.equal(h.active,h.search);
});
test('save restores focus to the enabled retry button after a failed write',async()=>{
 const h=await run({fails:true});assert.equal(h.save.disabled,false);assert.equal(h.active,h.save);
});
test('save leaves focus alone if it moved to another element or did not begin on save',async()=>{
 const h=await run({moved:true});assert.equal(h.active,h.elsewhere);
 const other=await run({startsOnSave:false});assert.equal(other.active,other.body);
});
