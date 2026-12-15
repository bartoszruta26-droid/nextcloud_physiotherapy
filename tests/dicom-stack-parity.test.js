/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {target,keyboardCommand}=require('../apps/nextcloud_dicomplus/js/stack-navigation.js');
const {navigate}=require('../apps/nextcloud_dicomplus/js/multiview-state.js');

test('single and multi viewport agree on stack navigation boundaries',()=>{
 const commands=['first','last','next','previous','unknown',-1,0,1,2,5,10,Infinity,0.5,null];
 for(let length=1;length<=32;length++){
  for(let i=0;i<length;i++)for(const action of commands){
   assert.equal(navigate(i,length,action),target(i,length,action),
    JSON.stringify({length,index:i,action}));
  }
 }
});
test('browser shortcuts are not consumed for any supported navigation key',()=>{
 const actions={ArrowRight:'next',ArrowLeft:'previous',PageDown:'next',PageUp:'previous',Home:'first',End:'last'};
 for(const [key,action] of Object.entries(actions)){
  assert.equal(keyboardCommand(key),action);
  for(const flag of ['altKey','ctrlKey','metaKey','shiftKey','isComposing']){
   assert.equal(keyboardCommand(key,{[flag]:true}),null,key+' '+flag);
  }
 }
});
