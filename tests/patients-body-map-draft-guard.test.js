/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/body-map.js'),'utf8');
function fixture(){
 class Element {
  constructor(tag){
   this.tag=tag;this.children=[];this.attributes=new Map();this.events=[];
   this.value='';this.textContent='';this.classList={toggle(){}};
  }
  appendChild(node){this.children.push(node);}
  replaceChildren(){this.children=[];}
  setAttribute(name,value){this.attributes.set(name,String(value));}
  getAttribute(name){return this.attributes.get(name);}
  dispatchEvent(event){this.events.push(event.type);}
 }
 const document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),querySelector:()=>null};
 const context=vm.createContext({document,Event:class {constructor(type){this.type=type;}}});
 vm.runInContext(source,context);
 const parent=new Element('fixture'),region=new Element('input'),side=new Element('input');
 let applied=0;
 context.PatientBodyMap(parent,region,side,false,()=>{applied++;});
 const panel=parent.children[0];
 const select=panel.children.find(n=>n.tag==='select');
 const apply=panel.children.find(n=>n.tag==='button');
 const status=panel.children.find(n=>n.getAttribute('role')==='status');
 const chooseFirst=()=>{select.value=select.children[1].value;select.onchange();};
 return {region,side,select,apply,status,chooseFirst,applied:()=>applied};
}

for(const field of ['region','side']){
 test('a change to '+field+' invalidates a pending body-map choice',()=>{
  const h=fixture();
  h.chooseFirst();
  assert.equal(h.apply.disabled,false);
  h[field].value='Odrębny wpis testowy';
  h.apply.onclick();
  assert.equal(h[field].value,'Odrębny wpis testowy');
  assert.equal(h.applied(),0);
  assert.deepEqual(h.region.events,[]);
  assert.deepEqual(h.side.events,[]);
  assert.equal(h.select.value,'');
  assert.equal(h.apply.disabled,true);
  assert.match(h.status.textContent,/Zachowano bieżący wpis/);
 });
}

test('an unchanged draft accepts the selected option only once',()=>{
 const h=fixture();
 h.chooseFirst();
 h.apply.onclick();
 const snapshot=[h.region.value,h.side.value];
 assert.ok(snapshot.every(Boolean));
 h.apply.onclick();
 assert.deepEqual([h.region.value,h.side.value],snapshot);
 assert.equal(h.applied(),1);
 assert.deepEqual(h.region.events,['input']);
 assert.deepEqual(h.side.events,['change']);
 assert.equal(h.apply.disabled,true);
});
