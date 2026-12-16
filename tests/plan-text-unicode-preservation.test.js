/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {format}=require('../js/plan-text.js');

test('plain-text export preserves original Unicode spelling in all visible labels and notes',()=>{
 const composed='Żółć';
 const decomposed='Z\u0307o\u0301łc\u0301';
 const description='Próba\u00a0lokalna 🟢';
 const plan={title:composed,description,items:[
  {title:decomposed,section:composed,notes:decomposed+' 🟢'},
  {title:composed,notes:'Znak z\u0327 kończy wpis'},
 ]};
 const expected=[
  composed,'Opis: '+description,'','1. '+decomposed,'Sekcja: '+composed,
  'Uwagi: '+decomposed+' 🟢','','2. '+composed,'Uwagi: Znak z\u0327 kończy wpis','',
 ].join('\n');
 assert.notEqual(composed,decomposed);
 assert.deepEqual(Buffer.from(format(plan)),Buffer.from(expected));
});
