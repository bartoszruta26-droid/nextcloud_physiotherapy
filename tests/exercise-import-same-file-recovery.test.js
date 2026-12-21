/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const importer=require('../js/exercise-import.js');
const src=fs.readFileSync(path.join(__dirname,'../js/import-ui.js'),'utf8');
const bytes=text=>Uint8Array.from(Buffer.from(text)).buffer;
function deferred(){
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
 return {promise,resolve,reject};
}
function fixture(){
 const controls=new Map(),calls=[];
 function el(){
  return {children:[],value:'',files:[],disabled:false,textContent:'',
    append(...nodes){this.children.push(...nodes);}, replaceChildren(){this.children=[];},
    addEventListener(name,fn){this[name]=fn;}};
 }
 function get(id){if(!controls.has(id))controls.set(id,el());return controls.get(id);}
 get('physio-app').dataset={api:'/fixture-only'};
 vm.runInNewContext(src,{document:{getElementById:get,createElement:el,createTextNode:x=>x},
   PhysioImport:importer,OC:{requestToken:'fixture'},fetch:async(url,request)=>{
    calls.push([url,request.method]);return {ok:true,json:async()=>[]};
   }});
 const file=get('physio-import-file');
 function select(name,read){
  const selection='/fakepath/'+name;
  if(file.value===selection)return null; // Models native same-file choice without a change event.
  file.value=selection;file.files=[{name,size:35,arrayBuffer:read}];
  return file.change();
 }
 return {get:id=>get('physio-import-'+id),file,select,calls};
}

test('invalid input allows the same filename to be chosen again after correction',async()=>{
 const h=fixture();
 await h.select('próba.json',async()=>bytes('{'));
 assert.equal(h.file.value,'');
 assert.equal(h.get('preview').children.length,0);
 assert.equal(h.get('save').disabled,true);
 const retry=h.select('próba.json',async()=>bytes('[{"name":"Fikcyjna poprawka"}]'));
 assert.notEqual(retry,null);
 await retry;
 assert.equal(h.file.value,'/fakepath/próba.json');
 assert.equal(h.get('preview').children[0].children[1],' Fikcyjna poprawka – ');
 assert.deepEqual(h.calls,[['/fixture-only','GET'],['/fixture-only','GET']]);
});

test('an earlier failed read cannot clear the current filename or preview',async()=>{
 const h=fixture(),old=deferred();
 const pending=h.select('stary.json',()=>old.promise);
 await h.select('obecny.json',async()=>bytes('[{"name":"Fikcyjna nowsza próba"}]'));
 old.reject(Error('synthetic late read failure'));
 await pending;
 assert.equal(h.file.value,'/fakepath/obecny.json');
 assert.equal(h.get('preview').children[0].children[1],' Fikcyjna nowsza próba – ');
 assert.doesNotMatch(h.get('status').textContent,/late read failure/);
 assert.equal(h.calls.every(([,method])=>method==='GET'),true);
});
