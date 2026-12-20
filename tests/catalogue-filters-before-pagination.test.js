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

test('atlas, category and difficulty narrow an existing page to matching rows only', () => {
  const match = {category:'gymnastics', difficulty:'beginner', bodyRegion:'Kolano'};
  const fixtures = Object.freeze([
    Object.freeze({...match,id:'one',title:'Próba 1'}),
    Object.freeze({...match,id:'wrong-difficulty',title:'Próba 2',difficulty:'advanced'}),
    Object.freeze({...match,id:'wrong-category',title:'Próba 3',category:'fitness'}),
    Object.freeze({...match,id:'wrong-area',title:'Próba 4',bodyRegion:'Bark'}),
    Object.freeze({...match,id:'two',title:'Próba 5'}),
  ]);
  assert.equal(page(filterRows(fixtures),2,2).current,2);
  const filtered = filterRows(fixtures,{area:'leg',category:'gymnastics',difficulty:'beginner'});
  const selected = page(filtered,2,2);
  assert.deepEqual(selected.rows.map(row=>row.id),['one','two']);
  assert.deepEqual([selected.current,selected.pages,selected.total],[0,1,2]);
  assert.equal(fixtures.length,5);
});
