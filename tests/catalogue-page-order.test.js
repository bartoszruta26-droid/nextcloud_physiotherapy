/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { filterRows, page } = require('../js/catalogue-filter.js');

const row = (id, title, updatedAt) => Object.freeze({ id, title, updatedAt });
const a = row('a-01', 'Próba 2', 7);
const b = row('b-01', 'PRÓBA 2', 7);
const c = row('c-01', 'Próba 10', 7);
const d = row('d-01', 'Próba 1', 8);

test('equal timestamps and titles retain the same page boundary across incoming order', () => {
  for (const source of [[c, b, a, d], [a, d, c, b], [d, b, c, a]]) {
    const immutable = Object.freeze(source);
    const sorted = filterRows(immutable, { sort: 'recent' });
    assert.deepEqual(page(sorted, 0, 2).rows.map(r => r.id), ['d-01', 'a-01']);
    assert.deepEqual(page(sorted, 1, 2).rows.map(r => r.id), ['b-01', 'c-01']);
    assert.equal(page(sorted, 1, 2).total, 4);
  }
});

test('name order uses natural Polish sorting rather than update time', () => {
  const source = Object.freeze([row('latest', 'Próba 10', 99),
    row('earliest', 'Próba 2', 1)]);
  assert.deepEqual(filterRows(source, { sort: 'title' }).map(r => r.id),
    ['earliest', 'latest']);
  assert.deepEqual(filterRows(source, { sort: 'recent' }).map(r => r.id),
    ['latest', 'earliest']);
});

test('recent order handles missing timestamps without letting them outrank dated rows', () => {
  const fixtures = [
    {id: 'bad', title: 'Ćwiczenie 10', updatedAt: 'nieznana data'},
    {id: 'missing', title: 'Ćwiczenie 2'},
    {id: 'old', title: 'Ćwiczenie 1', updatedAt: 1},
    {id: 'recent', title: 'Ćwiczenie 20', updatedAt: '12'},
  ];
  const ordered = filterRows(fixtures, {sort: 'recent'});
  assert.deepEqual(ordered.map(row => row.id), ['recent', 'old', 'missing', 'bad']);
  assert.deepEqual(page(ordered, 1, 2).rows.map(row => row.id), ['missing', 'bad']);
});

test('equal titles and timestamps remain deterministic across all permutations', () => {
  const fixtures = [a,b,c,d];
  function permutations(xs) {
    return xs.length === 0 ? [[]] : xs.flatMap((x,i) =>
      permutations(xs.filter((_,j) => i !== j)).map(rest => [x,...rest]));
  }
  for (const source of permutations(fixtures)) {
    const ordered = filterRows(Object.freeze(source), {sort:'recent'});
    for (const size of [1,2,3,4]) {
      const ids = [];
      for (let i=0;i<Math.ceil(fixtures.length/size);i++) {
        ids.push(...page(ordered,i,size).rows.map(r=>r.id));
      }
      assert.deepEqual(ids,['d-01','a-01','b-01','c-01']);
    }
  }
});
