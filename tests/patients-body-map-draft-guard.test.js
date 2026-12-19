/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/body-map.js'),'utf8');
function fixture(onApplied=()=>{}){
 class Element {
  constructor(tag){
   this.tag=tag;this.children=[];this.attributes=new Map();this.events=[];
   this.isConnected=true;this.value='';this.textContent='';this.classList={toggle(){}};
  }
  appendChild(node){this.children.push(node);}
  replaceChildren(){this.children=[];}
  setAttribute(name,value){this.attributes.set(name,String(value));}
  getAttribute(name){return this.attributes.get(name);}
  focus(){document.activeElement=this;}
  dispatchEvent(event){this.events.push(event.type);}
 }
 const document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),querySelector:()=>null};
 document.body=new Element('body');document.activeElement=document.body;
 const context=vm.createContext({document,Event:class {constructor(type){this.type=type;}}});
 vm.runInContext(source,context);
 const parent=new Element('fixture'),region=new Element('input'),side=new Element('input');
 let applied=0;
 context.PatientBodyMap(parent,region,side,false,()=>{applied++;onApplied({document,region});});
 const panel=parent.children[0];
 const select=panel.children.find(n=>n.tag==='select');
 const apply=panel.children.find(n=>n.tag==='button');
 const status=panel.children.find(n=>n.getAttribute('role')==='status');
 const chooseFirst=()=>{select.value=select.children[1].value;select.onchange();};
 const views=panel.children.find(n=>n.tag==='div').children;
 return {document,region,side,select,apply,status,views,chooseFirst,applied:()=>applied};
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

test('keyboard focus returns to the map choice after applying',()=>{
 const h=fixture(({document})=>{document.activeElement=document.body;});
 h.chooseFirst();
 h.apply.focus();
 h.apply.onclick();
 assert.equal(h.document.activeElement,h.select);
 assert.equal(h.applied(),1);
});

test('keyboard focus returns to the map choice when the draft changed',()=>{
 const h=fixture();
 h.chooseFirst();
 h.region.value='Nowy wpis fikcyjny';
 h.apply.focus();
 h.apply.onclick();
 assert.equal(h.document.activeElement,h.select);
 assert.equal(h.region.value,'Nowy wpis fikcyjny');
 assert.equal(h.applied(),0);
});

test('changing focus during apply does not steal focus',()=>{
 const h=fixture(({region})=>region.focus());
 h.chooseFirst();
 h.apply.focus();
 h.apply.onclick();
 assert.equal(h.document.activeElement,h.region);
});

test('a pointer action that did not focus Apply does not move focus',()=>{
 const h=fixture();
 h.region.focus();
 h.chooseFirst();
 h.apply.onclick();
 assert.equal(h.document.activeElement,h.region);
});

test('removing the map during apply does not attempt to focus it',()=>{
 let h;
 h=fixture(({document})=>{
  h.select.isConnected=false;
  document.activeElement=document.body;
 });
 h.chooseFirst();
 h.apply.focus();
 h.apply.onclick();
 assert.equal(h.document.activeElement,h.document.body);
});

for(const [from,to] of [[0,1],[1,0]]){
 test('switching side '+from+' → '+to+' invalidates an unapplied map choice',()=>{
  const h=fixture();
  h.region.value='Odrębna okolica testowa';
  h.side.value='Niezależna strona testowa';
  h.views[from].onclick();
  h.chooseFirst();
  assert.equal(h.apply.disabled,false);
  h.views[to].focus();
  h.views[to].onclick();
  assert.equal(h.views[to].getAttribute('aria-pressed'),'true');
  assert.equal(h.views[from].getAttribute('aria-pressed'),'false');
  assert.equal(h.document.activeElement,h.views[to]);
  assert.equal(h.select.value,'');
  assert.equal(h.apply.disabled,true);
  h.apply.onclick();
  assert.equal(h.region.value,'Odrębna okolica testowa');
  assert.equal(h.side.value,'Niezależna strona testowa');
  assert.deepEqual(h.region.events,[]);
  assert.deepEqual(h.side.events,[]);
  assert.equal(h.applied(),0);
 });
}
