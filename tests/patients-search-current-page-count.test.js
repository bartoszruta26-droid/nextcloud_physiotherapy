/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const src=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
const markup=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_patients/templates/main.php'),'utf8');
const a=src.indexOf(' function searchKey('),b=src.indexOf(' async function load()',a);
assert.ok(a>=0&&b>a);

function fixture(confirmed=true){
 let changes=0,display='';
 const target={set textContent(v){display=v;changes++;},get textContent(){return display;}};
 const operationStatus={textContent:'Nie potwierdzono operacji.'};
 const search={value:'',dataset:{}},state={value:'all'};
 const list={children:[],replaceChildren(){this.children=[];}};
 const rows=[{givenName:'Próba',familyName:'Żółć',archived:false},{givenName:'Próba',familyName:'Koło',archived:true}];
 const sandbox={list,rows,pageLoaded:confirmed,search,state,document:{activeElement:search,getElementById(id){return id==='patient-page-match-count'?target:operationStatus;}},
  el(parent,tag,textContent){const x={tag,textContent,children:[]};parent.children.push(x);return x;},
  button(){throw Error('Only the read-only fixture is expected');}};
 list.dataset={restricted:'yes'};sandbox.button=()=>{};
 const render=vm.runInNewContext(src.slice(a,b)+'\nrender;',sandbox);
 return {render,sandbox,search,state,target,operationStatus,changes:()=>changes};
}
test('visible current-page count follows text and archive filters without replacing errors or moving focus',()=>{
 const h=fixture();h.render();assert.equal(h.target.textContent,'Widoczne na tej stronie: 2 z 2.');
 h.state.value='archived';h.render();assert.equal(h.target.textContent,'Widoczne na tej stronie: 1 z 2.');
 h.search.value='żółć';h.render();assert.equal(h.target.textContent,'Widoczne na tej stronie: 0 z 2.');
 h.render();assert.equal(h.changes(),3);assert.equal(h.operationStatus.textContent,'Nie potwierdzono operacji.');
 assert.equal(h.sandbox.document.activeElement,h.search);
});
test('unconfirmed loads do not announce an empty confirmed page',()=>{
 const h=fixture(false);h.sandbox.rows=[];h.render();assert.equal(h.changes(),0);
 h.sandbox.pageLoaded=true;h.render();assert.equal(h.target.textContent,'Widoczne na tej stronie: 0 z 0.');
});
test('counts and operation messages occupy distinct status nodes',()=>{
 assert.match(markup,/<p id="patient-page-match-count" role="status" aria-atomic="true"><\/p>/);
 assert.match(markup,/<p id="patient-status" role="status"><\/p>/);
});
