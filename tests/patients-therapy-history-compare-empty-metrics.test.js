/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_patients/js/therapy-history.js'), 'utf8');
const addStart = source.indexOf(' function add(');
const addEnd = source.indexOf('\n function renderPeriod(', addStart);
const compareStart = source.indexOf(' function comparePeriods(');
const compareEnd = source.indexOf('\n function previousStart(', compareStart);
assert.ok(addStart >= 0 && addEnd > addStart && compareStart >= 0 && compareEnd > compareStart);

function node(tag) {
    return {tag, children: [], append(value) {this.children.push(value);}};
}
const compare = vm.runInNewContext(source.slice(addStart, addEnd) +
    source.slice(compareStart, compareEnd) + '\ncomparePeriods', {document: {createElement: node}});

function week(start, metrics) {
    return {zone: 'UTC', days: Object.fromEntries(Array.from({length: 7}, (_, i) =>
        ['2030-01-' + String(start + i).padStart(2, '0'), {completed: 0, interrupted: 0}])),
        ...metrics};
}

function rows(before, after) {
    const parent = node('section');
    compare(parent, before, after);
    const table = parent.children[0];
    assert.match(table.children[0].textContent, /Porównanie okresów/);
    const header = table.children[1];
    assert.deepEqual(header.children.map(n => [n.scope, n.textContent]),
        [['col', 'Miara'], ['col', '2030-01-07'], ['col', '2030-01-14'], ['col', 'Zmiana']]);
    return new Map(table.children.slice(2).map(row => {
        assert.equal(row.children[0].scope, 'row');
        return [row.children[0].textContent, row.children.slice(1).map(cell => cell.textContent)];
    }));
}

test('period comparison distinguishes a recorded zero from a period with no measurements', () => {
    const absent = {repetitions: 0, repetitionEntries: 0, meanDifficulty: 0, difficultyEntries: 0};
    const recordedZero = {repetitions: 0, repetitionEntries: 1, meanDifficulty: 0, difficultyEntries: 2};
    const result = rows(week(7, absent), week(14, recordedZero));
    assert.deepEqual(result.get('Powtórzenia'), ['—', '0', '—']);
    assert.deepEqual(result.get('Wpisy powtórzeń'), ['0', '1', '1']);
    assert.deepEqual(result.get('Średnia trudność'), ['—', '0', '—']);
    assert.deepEqual(result.get('Oceny trudności'), ['0', '2', '2']);
});

test('differences use selected minus prior period only when both values are present', () => {
    const result = rows(
        week(7, {sessions: 3, repetitions: 4, repetitionEntries: 1, meanPainChange: 0, pairedPainCount: 1}),
        week(14, {sessions: 1, repetitions: 0, repetitionEntries: 1, meanPainChange: -2, pairedPainCount: 1})
    );
    assert.deepEqual(result.get('Sesje'), ['3', '1', '-2']);
    assert.deepEqual(result.get('Powtórzenia'), ['4', '0', '-4']);
    assert.deepEqual(result.get('Średnia zmiana bólu'), ['0', '-2', '-2']);
});
