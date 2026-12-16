/* SPDX-License-Identifier: MIT */
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {filterRows}=require('../js/catalogue-filter.js');

test('no-equipment treats a whitespace-only field as empty but not a named item',()=>{
 const rows=[
  {id:'blank',title:'Próba 1',equipment:' \t\u00a0 ',description:'przykład z hasłem piłka'},
  {id:'named',title:'Próba 2',equipment:' Piłka '},
  {id:'missing',title:'Próba 3',description:'inny przykład'},
 ];
 const ids=options=>filterRows(rows,options).map(row=>row.id);
 assert.deepEqual(ids({noEquipment:true}),['blank','missing']);
 assert.deepEqual(ids({search:'pilka'}),['blank','named']);
 assert.deepEqual(ids({search:'pilka',noEquipment:true}),['blank']);
 assert.equal(rows[0].equipment,' \t\u00a0 ');
});
