/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {prepareCsv}=require('../js/exercise-import.js');

test('local CSV skips unquoted space-only rows before, between and after records',()=>{
 for(const lineBreak of ['\n','\r\n']){
  const text=[' \t ', 'title,category,instructions',
   'Fikcyjna A,fitness,"Pierwsza'+lineBreak+' \t '+lineBreak+'druga linia"',
   '\t  ', 'Fikcyjna B,gymnastics,Drugi opis', '  \t'].join(lineBreak);
  const result=prepareCsv('\uFEFF'+text);
  assert.equal(result.rejected,0);
  assert.equal(result.duplicates,0);
  assert.deepEqual(result.items.map(x=>x.title),['Fikcyjna A','Fikcyjna B']);
  assert.equal(result.items[0].instructions,'Pierwsza'+lineBreak+' \t '+lineBreak+'druga linia');
 }
});

test('rows with delimiters or quotes are still validated as records',()=>{
 const header='title,category\n';
 assert.throws(()=>prepareCsv(header+'" \t "'),/Niezgodna liczba kolumn CSV/);
 const counted=prepareCsv(header+'   ,fitness\nFikcyjna B,fitness');
 assert.equal(counted.rejected,1);
 assert.equal(counted.rejectionReasons.missingName,1);
 assert.deepEqual(counted.items.map(x=>x.title),['Fikcyjna B']);
 assert.throws(()=>prepareCsv(' \t '),/Brak nagłówka CSV/);
});
