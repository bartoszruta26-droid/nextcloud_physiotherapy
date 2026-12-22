/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../js/plans.js'),'utf8');
const start=src.indexOf(' function renderDraft(');
const render=src.slice(start,src.indexOf(' async function refreshCatalogue(',start));
assert.ok(render.includes('Kopiuj sekcję'));

test('section move controls name their direction and repeated or unnamed groups',()=>{
 const calls=[],items={replaceChildren(){this.children=[];}};
 const draft=['Próba A','Próba A','   ','Próba A'].map((section,i)=>({
  title:'Ćwiczenie '+i,section,exerciseId:'fictional-'+i,
 }));
 vm.runInNewContext(render+'\nrenderDraft();',{
  items,draft,fields:{},catalogue:[],refreshTemplateControls(){},editInput(){},
  el(parent){const item={children:[]};parent.children.push(item);return item;},
  button(parent,text,action){
   const b={text,action,attrs:{},setAttribute(key,value){this.attrs[key]=value;}};
   parent.children.push(b);return b;
  },
  moveSection(i,by){calls.push([i,by]);},
 });
 const controls=i=>items.children[i].children.filter(b=>b.text==='Sekcja ↑'||b.text==='Sekcja ↓');
 assert.equal(controls(1).length,0);
 for(const [i,name] of [[0,'Próba A'],[2,'Bez nazwy'],[3,'Próba A']]){
  const [up,down]=controls(i);
  for(const [control,direction] of [[up,'wyżej'],[down,'niżej']])
   assert.equal(control.attrs['aria-label'],`Sekcja ${direction}: ${name}, od ćwiczenia ${i+1}`);
  assert.equal(up.disabled,i===0);
  assert.equal(down.disabled,i===3);
 }
 controls(2)[0].action();controls(0)[1].action();
 assert.deepEqual(calls,[[2,-1],[0,1]]);
});
