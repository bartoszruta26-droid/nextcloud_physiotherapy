/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const source=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
function slice(start,end){
 const first=source.indexOf(start),last=source.indexOf(end,first);
 assert.ok(first>=0&&last>first);
 return source.slice(first,last);
}

function fixture(){
 const body={}, editor={}, oldCard={};
 const document={body,activeElement:oldCard};
 const output={children:[oldCard],contains(n){return this.children.includes(n);},replaceChildren(){
  if(this.contains(document.activeElement))document.activeElement=body;
  this.children=[];
 }};
 const focusCalls=[];
 const planSearch={value:'bursztyn',focus(options){focusCalls.push(options?.preventScroll);document.activeElement=this;}};
 const pending=[];
 const context={window:{},root:{dataset:{}},loadTicket:0,api:'/fixture',output,planSearch,document,planCount:{},
  req:async()=>new Promise(resolve=>pending.push(resolve)),
  el(parent,tag,text){const item={tag,text,dataset:{},children:[]};parent.children.push(item);return item;},
  button(){}};
 const load=vm.runInNewContext(slice(' function filterPlans()', " planSearch.addEventListener('input'")+
  slice(' function showPlanSummary(', ' function downloadText(')+
  slice(' async function load()', " form.addEventListener('submit'")+'\nload;',context);
 const reply=()=>pending.shift()([{id:'synthetic',title:'Bursztyn',items:[],description:''}]);
 return {load,reply,document,planSearch,focusCalls,editor,oldCard};
}
test('after replacing the focused list, the search regains keyboard focus without moving the page',async()=>{
 const f=fixture(),pending=f.load();
 assert.equal(f.document.activeElement,f.oldCard);
 f.reply();await pending;
 assert.equal(f.document.activeElement,f.planSearch);
 assert.deepEqual(f.focusCalls,[true]);
 assert.equal(f.planSearch.value,'bursztyn');
});
test('a later focus change outside the list wins over a pending reload',async()=>{
 const f=fixture(),pending=f.load();
 f.document.activeElement=f.editor;
 f.reply();await pending;
 assert.equal(f.document.activeElement,f.editor);
 assert.deepEqual(f.focusCalls,[]);
});
