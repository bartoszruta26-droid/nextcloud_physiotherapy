/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

test('fields and values from one synthetic entry type do not survive a type change',()=>{
 const source=readFileSync(join(__dirname,'../apps/nextcloud_patients/js/patients.js'),'utf8');
 const start=source.indexOf(' const detailFields=');
 const end=source.indexOf(' const fields=',start);
 assert.ok(start>=0&&end>start);
 const tree={children:[],replaceChildren(){this.children=[];},querySelectorAll(){
  const flatten=node=>[node,...node.children.flatMap(flatten)];
  return flatten(this).filter(node=>node.dataset?.detail!==undefined);
 }};
 const kind={value:'measurement'};
 const state=vm.runInNewContext(source.slice(start,end)+'\n({renderDetailInputs,readDetails})',{
   document:{getElementById(id){assert.equal(id,'medical-details');return tree;}},
   mf:{elements:{kind}},
   el(parent){const node={children:[],dataset:{},value:''};parent.children.push(node);return node;},
 });
 const field=key=>tree.querySelectorAll().find(x=>x.dataset.detail===key);
 const snapshot=()=>JSON.parse(JSON.stringify(state.readDetails()));

 state.renderDetailInputs();
 field('metric').value='Fikcyjna miara';
 field('value').value='0';
 field('method').value='Metoda A';
 assert.deepEqual(snapshot(),{metric:'Fikcyjna miara',value:'0',method:'Metoda A'});

 kind.value='functional_scale';
 state.renderDetailInputs();
 assert.equal(field('metric'),undefined);
 assert.equal(field('method').value,'');
 field('score').value='0';
 field('context').value='   ';
 assert.deepEqual(snapshot(),{score:'0'});

 kind.value='visit';
 state.renderDetailInputs();
 assert.deepEqual(snapshot(),{});
});
