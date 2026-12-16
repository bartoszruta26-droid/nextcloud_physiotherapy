/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {prepareCsv} = require('../js/exercise-import.js');

const fixture = instructions => 'title,category,instructions\r\n"Fikcyjna nazwa",fitness,"' + instructions + '"\r\n';

test('CSV instructions use a Unicode code point limit and never silently truncate', () => {
    const prefix = 'a'.repeat(15999) + '🟢';
    const good = prepareCsv(fixture(prefix));
    assert.equal(good.rejected, 0);
    assert.equal(good.items[0].instructions, prefix);
    assert.equal(Array.from(good.items[0].instructions).length, 16000);
    const rejected = prepareCsv(fixture(prefix + 'x'));
    assert.equal(rejected.rejected, 1);
    assert.deepEqual(rejected.items, []);
});

test('the CSV parser field limit is separate from rejecting a mapped row', () => {
    const parsed = prepareCsv(fixture('a'.repeat(64000)));
    assert.equal(parsed.rejected, 1);
    assert.deepEqual(parsed.items, []);
    assert.throws(() => prepareCsv(fixture('a'.repeat(64001))), /Zbyt długie pole CSV/);
});

test('oversized CSV row does not discard valid surrounding rows',()=>{
 const input='title,category,instructions\r\nFirst,fitness,OK\r\nToo long,fitness,'+'ą'.repeat(16001)+'\r\nLast,fitness,OK\r\n';
 const result=prepareCsv(input);
 assert.equal(result.rejected,1);
 assert.deepEqual(result.items.map(x=>x.title),['First','Last']);
});
