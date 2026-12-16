const test=require('node:test');
const assert=require('node:assert/strict');
const {matrix}=require('../js/public-plan-qr.js');
const origin='https://example.invalid',url=origin+'/public/'+ 'a'.repeat(64);
const encoder=()=>({addData(){},make(){},getModuleCount(){return 1;},isDark(){return true;}});
test('local encoding',()=>assert.deepEqual(matrix(url,origin,encoder),[[true]]));
for(const [name,value] of [['foreign origin',url.replace('example.invalid','other.invalid')],['query',url+'?x=1'],['fragment',url+'#x'],['short token',origin+'/public/a'],['http',url.replace('https:','http:')]])test('reject '+name,()=>assert.throws(()=>matrix(value,origin,encoder)));
