/* SPDX-License-Identifier: MIT */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {prepare,prepareCsv}=require('../js/exercise-import.js');

test('JSON import excludes rows that the exercise validator rejects for text controls',()=>{
 const rows=[
  {name:'Opis\fpróby'},
  {name:'Wskazówki',instructions:['Pierwsza\fdruga']},
  {name:'Sprzęt',equipment:'Taśma\fpróba'},
  {name:'Okolica',primaryMuscles:['ramię\fpróba']},
  {name:'Poprawny opis',instructions:['Pierwsza\tczęść','Druga część']},
 ];
 const result=prepare(rows);
 assert.equal(result.rejected,4);
 assert.equal(result.rejectionReasons.other,4);
 assert.deepEqual(result.items.map(item=>[item.title,item.instructions]),[['Poprawny opis','Pierwsza\tczęść\nDruga część']]);
});

test('CSV import rejects text controls but keeps tabs and quoted newlines',()=>{
 const fields=['title','description','instructions','precautions','equipment','bodyRegion'];
 const header=fields.concat('category').join(',');
 const badRows=fields.map((_,index)=>fields.map((field,i)=>i===index?'Tekst\fpróby':field==='title'?'Próba '+index:'').concat('fitness').join(','));
 const csv=[header,...badRows,'Poprawny opis,,"Pierwsza\tczęść\nDruga część",,,,fitness'].join('\n');
 const result=prepareCsv(csv);
 assert.equal(result.rejected,badRows.length);
 assert.equal(result.rejectionReasons.other,badRows.length);
 assert.deepEqual(result.items.map(item=>[item.title,item.instructions]),[['Poprawny opis','Pierwsza\tczęść\nDruga część']]);
});
