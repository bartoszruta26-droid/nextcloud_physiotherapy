/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {test}=require('node:test');

const source=fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/multiview.js'),'utf8');
const handler=source.match(/^\s*surface\.addEventListener\('auxclick'.*$/m)?.[0];
assert.ok(handler,'real comparison auxiliary-click handler');
function bind(panel){
 let listener;
 vm.runInNewContext(handler, {p:panel,surface:{addEventListener(type,fn){
  assert.equal(type,'auxclick');listener=fn;
 }}});
 return (button,defaultPrevented=false)=>{
  let calls=0;
  listener({button,defaultPrevented,preventDefault(){calls++;}});
  return calls;
 };
}
test('middle click is reserved only while this panel has a displayed preview',()=>{
 const pane={displayed:null}, neighbor={displayed:{}};
 const send=bind(pane), other=bind(neighbor);
 assert.equal(send(1),0);
 assert.equal(other(1),1);
 pane.displayed={};
 assert.equal(send(1),1);
 pane.displayed=null;
 assert.equal(send(1),0);
});
test('loaded panels leave right and already-handled clicks alone',()=>{
 const click=bind({displayed:{}});
 assert.equal(click(2),0);
 assert.equal(click(1,true),0);
 assert.equal(click(1),1);
});
