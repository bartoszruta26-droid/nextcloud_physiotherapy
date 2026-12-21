/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../js/plans.js'),'utf8');
const use=source.match(/^ templateName\.addEventListener\('keydown'.*$/m)?.[0];
assert.ok(use);

function setup(){
 let handler, prevented=0;
 const templateName={
  value:'Próba',
  addEventListener(type, cb){assert.equal(type,'keydown');handler=cb;},
 };
 vm.runInNewContext(use,{templateName});
 return {
  templateName,
  press(key,isComposing){
   handler({key,isComposing,preventDefault(){prevented++;}});
   return prevented;
  },
 };
}

test('Enter during text composition is left to the input method',()=>{
 const field=setup();
 assert.equal(field.press('Enter',true),0);
 assert.equal(field.templateName.value,'Próba');
 assert.equal(field.press('Enter',false),1);
});

test('ordinary Enter in the template name still cannot submit the outer form',()=>{
 const field=setup();
 assert.equal(field.press('ArrowDown',false),0);
 assert.equal(field.press('Enter',false),1);
});
