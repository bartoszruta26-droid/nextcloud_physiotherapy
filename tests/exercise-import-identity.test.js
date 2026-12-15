const test = require('node:test');
const assert = require('node:assert/strict');
const { map, prepare } = require('../js/exercise-import.js');

test('duplicate spellings do not hide different category, region, or equipment', () => {
  const src = {name:'Próba  A', category:'strength', primaryMuscles:['ramię'], equipment:'Pasek'};
  const existing = Object.freeze([Object.freeze(map(src))]);
  const regionVariant = {...src, primaryMuscles:['bark']};
  const equipmentVariant = {...src, equipment:'Uchwyt'};
  const categoryVariant = {...src, category:'stretching'};
  const rows = Object.freeze([
    Object.freeze({...src, name:' PRÓBA A ', equipment:' pasek '}),
    Object.freeze(regionVariant),
    Object.freeze(equipmentVariant),
    Object.freeze(categoryVariant),
    Object.freeze({...regionVariant, name:'próba A'}),
  ]);
  const result = prepare(rows, existing);
  assert.deepEqual(result.items, [map(regionVariant), map(equipmentVariant), map(categoryVariant)]);
  assert.equal(result.duplicates, 2);
  assert.equal(result.rejected, 0);
  assert.equal(existing[0].title, 'Próba  A');
});
