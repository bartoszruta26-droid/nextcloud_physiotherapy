/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../js/catalogue.js'),'utf8');
const start=source.indexOf(' function chooseArea(');
const end=source.indexOf('\n const changed=',start);
assert.ok(start>=0&&end>start,'real atlas click and selection handlers');

function fixture(){
 const button={dataset:{area:'arm'},states:[],setAttribute(key,value){assert.equal(key,'aria-pressed');this.states.push(value);}};
 const shape={dataset:{area:'arm'},states:[],classList:{toggle(key,value){assert.equal(key,'selected');shape.states.push(value);}}};
 const atlas={
  querySelectorAll(selector){return selector.startsWith('button')?[button]:[shape];},
  contains(node){return [button,shape].includes(node);},
  addEventListener(type,fn){assert.equal(type,'click');this.click=fn;}
 };
 const renders=[];
 const api=vm.runInNewContext(`let area='arm',pageIndex=2;\n${source.slice(start,end)}
 ({state:()=>[area,pageIndex]})`,{atlas,render(){renders.push(1);}});
 return {atlas,button,shape,renders,state:()=>Array.from(api.state())};
}

test('a consumed atlas click leaves the selected area and catalogue page in place',()=>{
 const h=fixture();
 h.atlas.click({defaultPrevented:true,target:{closest:()=>h.button}});
 assert.deepEqual(h.state(),['arm',2]);
 assert.deepEqual(h.renders,[]);
 assert.deepEqual(h.button.states,[]);
 assert.deepEqual(h.shape.states,[]);
});

test('a click without an element target leaves the current selection unchanged',()=>{
 const h=fixture();
 for(const target of [null,{}])h.atlas.click({target});
 assert.deepEqual(h.state(),['arm',2]);
 assert.deepEqual(h.renders,[]);
});

test('an uncancelled atlas click still clears the active area and starts at page one',()=>{
 const h=fixture();
 h.atlas.click({defaultPrevented:false,target:{closest:()=>h.shape}});
 assert.deepEqual(h.state(),['',0]);
 assert.deepEqual(h.renders,[1]);
 assert.deepEqual(h.button.states,['false']);
 assert.deepEqual(h.shape.states,[false]);
});
