/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../apps/nextcloud_patients/js/patients.js'),'utf8');
const start=source.indexOf(' function searchKey(');
const end=source.indexOf("\n form.addEventListener('submit'",start);
assert.ok(start>=0&&end>start);

test('accent preference rerenders the confirmed page without discarding search or moving focus',()=>{
 const node=props=>({...props,events:new Map(),addEventListener(type,fn){this.events.set(type,fn);}});
 const search=node({value:'FIK ŁO\u0301DZ\u0301',dataset:{}});
 const toggle=node({checked:false}),state=node({value:'active'}),prev=node({disabled:false}),next=node({disabled:true});
 const list={children:[],replaceChildren(){this.children=[];}};
 const count={textContent:''};
 const doc={activeElement:toggle,getElementById(id){return id==='patient-search-fold'?toggle:id==='patient-page-match-count'?count:null;}};
 const controls={list,search,state,prev,next,status:{},document:doc,
  req(){assert.fail('changing a local preference must not fetch another page');},
  el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;},
  button(){},
 };
 const readOffset=vm.runInNewContext(
  "let pageLoaded=true,offset=100,loadTicket=0;"+
  "const rows=[{givenName:'Fik',familyName:'Łódź',archived:false},"+
  "{givenName:'Fik',familyName:'Lodz',archived:false},{givenName:'Archiwum Fik',familyName:'Lodz',archived:true}];"+
  source.slice(start,end)+'\nrender();()=>offset',controls);
 const headings=()=>list.children.filter(x=>x.tag==='article').map(x=>x.children[0].text);
 const unchanged=()=>{
  assert.equal(search.value,'FIK ŁO\u0301DZ\u0301');
  assert.equal(state.value,'active');
  assert.equal(readOffset(),100);
  assert.equal(prev.disabled,false);
  assert.equal(next.disabled,true);
  assert.equal(doc.activeElement,toggle);
 };
 assert.deepEqual(headings(),['Fik Łódź']);
 toggle.checked=true;toggle.events.get('change')();
 assert.deepEqual(headings(),['Fik Łódź','Fik Lodz']);
 unchanged();
 toggle.checked=false;toggle.events.get('change')();
 assert.deepEqual(headings(),['Fik Łódź']);
 unchanged();
});
