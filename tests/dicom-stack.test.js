const assert=require('node:assert/strict');
const {state,target,keyboardCommand}=require('../apps/nextcloud_dicomplus/js/stack-navigation.js');
assert.deepEqual(state(0,0),{value:0,max:1,previous:false,next:false});
assert.deepEqual(state(0,3),{value:1,max:3,previous:false,next:true});
assert.deepEqual(state(2,3),{value:3,max:3,previous:true,next:false});
assert.equal(target(1,3,'first'),0);
assert.equal(target(1,3,'last'),2);
assert.equal(target(0,3,'previous'),null);
assert.equal(target(2,3,'next'),null);
assert.equal(target(0,0,'next'),null);
assert.equal(target(0,3,2),2);
assert.equal(target(0,3,3),null);
assert.equal(target(0,3,1.5),null);
assert.throws(()=>state(1,0));assert.throws(()=>state(3,3));
assert.equal(keyboardCommand('ArrowRight'),'next');
assert.equal(keyboardCommand('ArrowLeft'),'previous');
assert.equal(keyboardCommand('PageDown'),'next');
assert.equal(keyboardCommand('PageUp'),'previous');
assert.equal(keyboardCommand('Home'),'first');
assert.equal(keyboardCommand('End'),'last');
assert.equal(keyboardCommand('Tab'),null);
for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey','isComposing']){
 assert.equal(keyboardCommand('PageDown',{[modifier]:true}),null);
}
assert.equal(target(2,3,keyboardCommand('PageDown')),null);
assert.equal(target(0,3,keyboardCommand('PageUp')),null);
console.log('DICOM stack navigation tests OK');

{
const test=require('node:test');
test('down next',()=>assert.equal(keyboardCommand('ArrowDown'),'next'));
test('up previous',()=>assert.equal(keyboardCommand('ArrowUp'),'previous'));
test('down advances a slice',()=>assert.equal(target(1,3,keyboardCommand('ArrowDown')),2));
test('up moves back a slice',()=>assert.equal(target(1,3,keyboardCommand('ArrowUp')),0));
test('down stops at end',()=>assert.equal(target(2,3,keyboardCommand('ArrowDown')),null));
test('up stops at start',()=>assert.equal(target(0,3,keyboardCommand('ArrowUp')),null));
test('empty stack unchanged',()=>assert.equal(target(0,0,keyboardCommand('ArrowDown')),null));
test('single slice unchanged',()=>assert.equal(target(0,1,keyboardCommand('ArrowUp')),null));
test('modified vertical keys untouched',()=>{for(const key of ['ArrowDown','ArrowUp'])for(const modifier of ['altKey','ctrlKey','metaKey','shiftKey','isComposing'])assert.equal(keyboardCommand(key,{[modifier]:true}),null);});
test('existing horizontal and unrelated keys unchanged',()=>{assert.equal(keyboardCommand('ArrowRight'),'next');assert.equal(keyboardCommand('ArrowLeft'),'previous');assert.equal(keyboardCommand('Tab'),null);});
}

{
const keyTest=require('node:test');
for(const key of ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'])keyTest('ignore consumed '+key,()=>assert.equal(keyboardCommand(key,{defaultPrevented:true}),null));
keyTest('ordinary unconsumed key still maps',()=>assert.equal(keyboardCommand('ArrowDown',{defaultPrevented:false}),'next'));
keyTest('null options behave as absent options',()=>assert.equal(keyboardCommand('Home',null),'first'));
}

{
const test=require('node:test');
test('Home and End change a multi-slice stack only when needed',()=>{
 const first=keyboardCommand('Home'),last=keyboardCommand('End');
 for(const [index,homeTarget,endTarget] of [[0,null,2],[1,0,2],[2,0,null]]){
  assert.equal(target(index,3,first),homeTarget);
  assert.equal(target(index,3,last),endTarget);
 }
});
test('Home and End leave empty or single-slice stacks unchanged',()=>{
 for(const count of [0,1]){
  assert.equal(target(0,count,keyboardCommand('Home')),null);
  assert.equal(target(0,count,keyboardCommand('End')),null);
 }
});
}
