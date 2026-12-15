const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

test('quoted newlines do not consume the CSV record budget', () => {
  const header = 'title,category,instructions\r\n';
  const rows = Array.from({length:5000}, (_,i) =>
    'Próba ' + i + ',fitness,"Wiersz A\r\nWiersz B"');
  const exact = header + rows.join('\r\n');
  const output = prepareCsv(exact);
  assert.equal(output.items.length, 5000);
  assert.equal(output.rejected, 0);
  assert.equal(output.duplicates, 0);
  assert.equal(output.items.at(-1).instructions, 'Wiersz A\r\nWiersz B');
  assert.throws(() => prepareCsv(exact + '\r\nNastępna próba,fitness,tekst'), /Limit CSV: 5000/);
});
