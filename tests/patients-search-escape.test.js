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

function fixture(){
 const node=props=>({...props,events:new Map(),addEventListener(type,fn){this.events.set(type,fn);}});
 const search=node({value:'Fik-1',dataset:{foldDiacritics:'true'}});
 const state=node({value:'active'}),prev=node({disabled:false}),next=node({disabled:true});
 const list={children:[],replaceChildren(){this.children=[];}};
 const doc={activeElement:search,getElementById(){return null;}};
 const controls={list,search,state,prev,next,status:{},document:doc,
  req(){assert.fail('local filter must not request another page');},
  el(parent,tag,text){const child={tag,text,children:[]};parent.children.push(child);return child;},
  button(){},
 };
 const stateCode="let pageLoaded=true,offset=100,loadTicket=0;\n"+
  "const rows=[{givenName:'Fik-1',familyName:'A',archived:false},"+
  "{givenName:'Fik-2',familyName:'B',archived:false},{givenName:'Fik-3',familyName:'C',archived:true}];\n";
 const readOffset=vm.runInNewContext(stateCode+source.slice(start,end)+'\nrender();()=>offset',controls);
 function press(props={}){
  const event={key:'Escape',defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...props};
  const keydown=search.events.get('keydown');
  assert.equal(typeof keydown,'function','local search has a dedicated key handler');
  keydown(event);return event;
 }
 const shown=()=>list.children.map(a=>a.children[0]?.text);
 return {press,search,state,prev,next,doc,readOffset,shown};
}

test('Escape clears only the local patient search on the confirmed page',()=>{
 const f=fixture();
 assert.deepEqual(f.shown(),['Fik-1 A']);
 assert.equal(f.press().defaultPrevented,true);
 assert.equal(f.search.value,'');
 assert.deepEqual(f.shown(),['Fik-1 A','Fik-2 B']);
 assert.equal(f.state.value,'active');
 assert.equal(f.search.dataset.foldDiacritics,'true');
 assert.equal(f.readOffset(),100);
 assert.equal(f.prev.disabled,false);
 assert.equal(f.next.disabled,true);
 assert.equal(f.doc.activeElement,f.search);
 assert.equal(f.press().defaultPrevented,false,'empty search does not consume Escape');
});
test('patient search leaves composition, shortcuts and already handled keys alone',()=>{
 for(const props of [{isComposing:true},{keyCode:229},{altKey:true},{ctrlKey:true},
                     {metaKey:true},{shiftKey:true},{key:'Enter'},{defaultPrevented:true}]){
  const f=fixture();
  assert.equal(f.press(props).defaultPrevented,Boolean(props.defaultPrevented));
  assert.equal(f.search.value,'Fik-1');
  assert.deepEqual(f.shown(),['Fik-1 A']);
 }
});
