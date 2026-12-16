/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

test('CSV maps optional fields by header after a BOM and reordered columns', () => {
    const csv = '\uFEFFequipment,category,instructions,title\r\n,fitness,"Litera, potem ""cytat""",Próba';
    const result = prepareCsv(csv);
    assert.equal(result.rejected, 0);
    assert.equal(result.items.length, 1);
    const [item] = result.items;
    assert.equal(item.title, 'Próba');
    assert.equal(item.category, 'fitness');
    assert.equal(item.equipment, '');
    assert.equal(item.instructions, 'Litera, potem "cytat"');
    assert.match(item.description, /lokalny CSV/);
});

test('CSV rejects headings that become duplicates only after trimming', () => {
    assert.throws(
        () => prepareCsv('title,category, instructions ,instructions\nPróba,fitness,A,B'),
        /Nieobsługiwany nagłówek CSV/,
    );
});

test('CSV reports a column count error instead of returning an earlier valid row', () => {
    for (const wrong of ['Druga,fitness', 'Druga,fitness,tekst,extra']) {
        const csv = 'title,category,instructions\nPierwsza,fitness,dowolne\n' + wrong;
        assert.throws(() => prepareCsv(csv), /Niezgodna liczba kolumn CSV/);
    }
});
