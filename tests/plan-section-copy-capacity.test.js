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
function setup(names){
 const items={children:[],replaceChildren(){this.children=[];}};
 const draft=names.map((section,i)=>({title:'Fikcyjne ćwiczenie '+i,section}));
 function add(parent,kind,text,fn){
  const control={kind,text,fn,disabled:false,children:[],setAttribute(){},focus(){}};
  parent.children.push(control);
  return control;
 }
 const context={items,draft,catalogue:[],fields:{},el:add,
  editInput:(p,k,v,fn)=>add(p,'input',k,fn),button:(p,t,fn)=>add(p,'button',t,fn),
  refreshTemplateControls(){}};
 const api=vm.runInNewContext(slice(' function copyDraft(', ' function moveSection(')+
  slice(' function renderDraft(', '  refreshTemplateControls();\n }')+
  '  refreshTemplateControls();\n }\n({renderDraft,copySection})',context);
 api.renderDraft();
 return {api,draft,get:(i,text)=>items.children[i].children.find(control=>control.text===text)};
}
test('copy is disabled only where the whole section cannot fit',()=>{
 const f=setup(['Dwa','Dwa',...Array.from({length:97},(_,i)=>'Solo '+i)]);
 assert.equal(f.get(0,'Kopiuj sekcję').disabled,true);
 assert.equal(f.get(2,'Kopiuj sekcję').disabled,false);
 assert.throws(()=>f.api.copySection(0),/Limit 100/);
 assert.equal(f.draft.length,99);
 f.get(2,'Kopiuj sekcję').fn();
 assert.equal(f.draft.length,100);
 assert.equal(f.get(0,'Kopiuj sekcję').disabled,true);
});
test('editing a section updates the limit without rebuilding the focussed input',()=>{
 const f=setup(['A','B',...Array.from({length:97},(_,i)=>'Solo '+i)]);
 const input=f.get(1,'Sekcja'),copy=f.get(0,'Kopiuj sekcję');
 assert.equal(copy.disabled,false);
 input.fn('A');
 assert.equal(f.get(1,'Sekcja'),input);
 assert.equal(copy.disabled,true);
 input.fn('B');
 assert.equal(copy.disabled,false);
});
