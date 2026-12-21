/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

const first = 'Próba,fitness,Strefa|A,Przyrząd,"Opis pierwszego wpisu"';
const second = 'Próba,fitness,Strefa,A|Przyrząd,"Opis drugiego wpisu"';
const header = 'title,category,bodyRegion,equipment,description';

test('a separator inside region or equipment does not collapse distinct import records', () => {
    const preview = prepareCsv([header, first, second].join('\n'));
    assert.equal(preview.rejected, 0);
    assert.equal(preview.duplicates, 0);
    assert.deepEqual(preview.items.map(({bodyRegion, equipment}) => [bodyRegion,equipment]),
        [['Strefa|A','Przyrząd'],['Strefa','A|Przyrząd']]);
    assert.match(preview.items[0].description, /Opis pierwszego wpisu/);
    assert.match(preview.items[1].description, /Opis drugiego wpisu/);
});

test('an existing row suppresses only its normalized equivalent, not a shifted separator', () => {
    const existing = Object.freeze({title:'próba',category:'fitness',
        bodyRegion:' STREFA｜A ',equipment:'przyrząd',description:'Zachowana treść'});
    const preview = prepareCsv([header, first, second].join('\n'), [existing]);
    assert.equal(preview.rejected, 0);
    assert.equal(preview.duplicates, 1);
    assert.deepEqual(preview.items.map(({bodyRegion, equipment}) => [bodyRegion,equipment]),
        [['Strefa','A|Przyrząd']]);
    assert.equal(existing.description, 'Zachowana treść');
});
