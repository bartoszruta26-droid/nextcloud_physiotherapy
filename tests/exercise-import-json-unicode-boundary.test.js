/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile, decodeImportText} = require('../js/exercise-import.js');

function load(records) {
  const bytes = new TextEncoder().encode(JSON.stringify(records));
  return prepareFile(decodeImportText(bytes), 'fixture.JSON');
}

test('escaped unpaired UTF-16 in valid JSON is rejected per row, not repaired', () => {
  const result = load([
    {name:'Próba A', instructions:['\uD800']},
    {name:'Próba B', equipment:'\uDC00'},
    {name:'Próba C', primaryMuscles:['\uD800']},
    {name:'Próba \uD800'},
    {name:'Próba 🟢', instructions:['Powoli 🟢']},
  ]);
  assert.equal(result.rejected, 4);
  assert.equal(result.rejectionReasons.invalidUnicode, 4);
  assert.equal(result.duplicates, 0);
  assert.deepEqual(result.items.map(x => [x.title, x.instructions]), [['Próba 🟢', 'Powoli 🟢']]);
});

test('supplementary characters count once at the JSON title boundary', () => {
  const title = '🟢'.repeat(160);
  const result = load([{name:title}, {name:title + 'a'}]);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, title);
  assert.equal(result.rejectionReasons.nameTooLong, 1);
});

test('JSON boundary rejection preserves surrounding records and their order',()=>{
 const result=load([{name:'First'},{name:'ą'.repeat(161)},{name:'Last'}]);
 assert.equal(result.rejected,1);
 assert.deepEqual(result.items.map(x=>x.title),['First','Last']);
 assert.equal(result.duplicates,0);
});
