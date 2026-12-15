/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {filterRows, matchesArea} = require('../js/catalogue-filter.js');

for (const [name, separator] of [
    ['comma', ','], ['semicolon', ';'], ['slash', '/'],
    ['LF', '\n'], ['CRLF', '\r\n'], ['pipe', '|']
]) {
    test(`atlas recognizes each whole region across a ${name} separator`, () => {
        const label = `  ŁOKIEĆ ${separator}  KOLANO  `;
        const rows = [
            {id: 'multi', title: 'Fikcyjny rekord wieloobszarowy', bodyRegion: label},
            {id: 'single', title: 'Fikcyjny rekord barku', bodyRegion: 'Bark'},
            {id: 'near', title: 'Fikcyjny rekord podobnej etykiety', bodyRegion: 'Łokieć opisowy'},
        ];
        assert.equal(matchesArea(label, 'arm'), true);
        assert.equal(matchesArea(label, 'leg'), true);
        assert.equal(matchesArea(label, 'shoulder'), false);
        assert.deepEqual(filterRows(rows, {area: 'arm'}).map(row => row.id), ['multi']);
        assert.deepEqual(filterRows(rows, {area: 'leg'}).map(row => row.id), ['multi']);
        assert.deepEqual(filterRows(rows, {area: 'shoulder'}).map(row => row.id), ['single']);
        assert.equal(rows[0].bodyRegion, label);
    });
}
test('mixed delimiters ignore empty region tokens without inventing another match', () => {
    const label = '; ||   Łokieć /, /   Kolano\r\n;\n';
    assert.equal(matchesArea(label, 'arm'), true);
    assert.equal(matchesArea(label, 'leg'), true);
    assert.equal(matchesArea(label, 'foot'), false);
    assert.equal(matchesArea('; || /,\r\n', 'arm'), false);
});
