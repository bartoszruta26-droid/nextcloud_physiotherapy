/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

test('CSV preview keeps valid rows in order and accounts for each rejected or duplicate row once', () => {
  const csv = [
    'title,category,instructions',
    'Próba A,fitness,Pierwszy opis',
    ' PRÓBA A ,fitness,Duplikat',
    ',fitness,Brak nazwy',
    'Próba B,gymnastics,Drugi opis',
    'Próba C,nieznana,Inna przyczyna',
    'Zapisana próba,fitness,Już istnieje',
  ].join('\r\n');
  const existing = [{title:'Zapisana próba', category:'fitness', bodyRegion:'', equipment:''}];
  const result = prepareCsv(csv, existing);
  assert.deepEqual(result.items.map(({title,instructions}) => [title,instructions]), [
    ['Próba A','Pierwszy opis'], ['Próba B','Drugi opis'],
  ]);
  assert.equal(result.duplicates, 2);
  assert.equal(result.rejected, 2);
  assert.deepEqual(result.rejectionReasons, {missingName:1,nameTooLong:0,invalidUnicode:0,other:1});
  assert.equal(result.items.length + result.duplicates + result.rejected, 6);
});
