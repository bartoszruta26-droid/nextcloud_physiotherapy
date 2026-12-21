/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareFile} = require('../js/exercise-import.js');

const issues = {missingName:0, nameTooLong:0, invalidUnicode:0, other:2};

test('a wrong CSV category or difficulty does not shadow a later valid row', () => {
  const csv = [
    'title,category,difficulty',
    'Fikcyjna próba,stretching,beginner',
    'Fikcyjna próba,gymnastics,unknown',
    'Fikcyjna próba,gymnastics,advanced',
    'Fikcyjna próba,gymnastics,beginner',
  ].join('\n');
  const result = prepareFile(csv, 'sample.csv');
  assert.equal(result.rejected, 2);
  assert.deepEqual(result.rejectionReasons, issues);
  assert.equal(result.duplicates, 1);
  assert.deepEqual(result.items.map(({title, category, difficulty}) => [title, category, difficulty]),
    [['Fikcyjna próba', 'gymnastics', 'advanced']]);
});

test('missing CSV difficulty uses the default but an explicit wrong value is rejected', () => {
  const noColumn = prepareFile('title,category\nPróba,fitness', 'sample.csv');
  assert.equal(noColumn.items[0].difficulty, 'beginner');
  const result = prepareFile([
    'title,category,difficulty',
    'Fikcyjny błąd,fitness,unknown',
    'Fikcyjny domyślny,fitness,',
    'Fikcyjny jawny,fitness,intermediate',
  ].join('\n'), 'sample.csv');
  assert.equal(result.rejected, 1);
  assert.deepEqual(result.items.map(({difficulty}) => difficulty), ['beginner', 'intermediate']);
});

test('the external JSON adapter does not replace the strict local CSV rules', () => {
  const json = JSON.stringify([{name:'Próba', category:'stretching', level:'unknown'}]);
  const result = prepareFile(json, 'sample.json');
  assert.equal(result.rejected, 0);
  assert.deepEqual(result.items.map(({category, difficulty}) => [category, difficulty]),
    [['gymnastics', 'beginner']]);
  assert.equal(prepareFile('title,category,difficulty\nPróba,stretching,unknown', 'sample.csv').rejected, 1);
});
