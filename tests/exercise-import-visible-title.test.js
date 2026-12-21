/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const test=require('node:test');
const {prepare,prepareCsv}=require('../js/exercise-import.js');

const formats=[
 ['JSON',names=>prepare(names.map(name=>({name})))],
 ['CSV',names=>prepareCsv('title,category\n'+names.map(name=>'"'+name+'",fitness').join('\n'))]
];

for(const [format,preview] of formats){
 test(format+' rejects names made only of formatting and whitespace without losing valid rows',()=>{
  const visible='Próba 👩‍🔬';
  const data=preview(['\u200B','\u00A0\u2060\u200D\u202F',visible,'Zwykły opis']);
  assert.deepEqual(data.items.map(item=>item.title),[visible,'Zwykły opis']);
  assert.equal(data.rejected,2);
  assert.equal(data.duplicates,0);
  assert.deepEqual(data.rejectionReasons,{missingName:2,nameTooLong:0,invalidUnicode:0,other:0});
 });
 test(format+' preserves invalid-Unicode and invalid-control diagnostics for invalid titles',()=>{
  const data=preview(['\u200B\uD800','\u200B\u0000','Próba']);
  assert.deepEqual(data.items.map(item=>item.title),['Próba']);
  assert.deepEqual(data.rejectionReasons,{missingName:0,nameTooLong:0,invalidUnicode:1,other:1});
 });
}
