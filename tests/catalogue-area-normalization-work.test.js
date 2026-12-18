/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {test}=require('node:test');
const vm=require('node:vm');

const source=fs.readFileSync(require.resolve('../js/catalogue-filter.js'),'utf8');
test('the body-area filter normalizes only the whole label or the necessary tokens',()=>{
  const context=vm.createContext({calls:0,module:{exports:{}}});
  vm.runInContext('const nativeNormalize=String.prototype.normalize; String.prototype.normalize=function(...args){calls++;return nativeNormalize.apply(this,args);};',context);
  vm.runInContext(source,context);
  const {matchesArea}=context.module.exports;
  for(const [label,area,result,count] of [
    ['ŁYDKI','leg',true,1],
    ['Stopy i stawy skokowe','foot',true,1],
    ['nieznane','head',false,1],
    ['głowa; bark / łydki','head',true,2],
    ['głowa; bark / łydki','leg',true,4],
    ['głowa; bark / łydki','foot',false,4],
    ['biodro,','hip',true,2],
  ]){
    context.calls=0;
    assert.equal(matchesArea(label,area),result);
    assert.equal(context.calls,count,label+' / '+area);
  }
});
