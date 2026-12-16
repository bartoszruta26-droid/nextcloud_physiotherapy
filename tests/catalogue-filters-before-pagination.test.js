/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {filterRows, page} = require('../js/catalogue-filter.js');

test('shared scope, no equipment and all search terms apply before pagination', () => {
  const common = {title:'Próba 2', instructions:'Ćwicz łagodnie', category:'gymnastics',
                  equipment:'   ', editable:false, bodyRegion:'Łokieć'};
  const fixtures = Object.freeze([
    Object.freeze({...common,id:'wrong-scope',editable:true}),
    Object.freeze({...common,id:'needs-equipment',equipment:'Piłka'}),
    Object.freeze({...common,id:'missing-term',instructions:'Obrót'}),
    Object.freeze({...common,id:'later',title:'Próba 10'}),
    Object.freeze({...common,id:'first'}),
  ]);
  const opts = {scope:'shared',noEquipment:true,search:'  LOKIEC CWICZ  '};
  const filtered = filterRows(fixtures,opts);
  assert.deepEqual(filtered.map(x=>x.id),['first','later']);
  assert.equal(page(filtered,0,1).total,2);
  assert.deepEqual(page(filtered,1,1).rows.map(x=>x.id),['later']);
  assert.deepEqual(filterRows(fixtures,{...opts,scope:'own'}).map(x=>x.id),['wrong-scope']);
  assert.deepEqual(fixtures.map(x=>x.id),['wrong-scope','needs-equipment','missing-term','later','first']);
});
