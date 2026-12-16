/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {queue, Player} = require('../js/plan-player-core.js');

test('queue rejects a missing slot instead of renumbering the remaining plan items', () => {
  const first = {title:'Próba A'}, last = {title:'Próba B'};
  const items = [first, , last];
  assert.throws(() => queue({items}), /Brak nazwy/);
  assert.equal(items.length, 3);
  assert.equal(Object.hasOwn(items, 1), false);
  assert.deepEqual(queue({items:[first,last]}).map(step => step.title), ['Próba A','Próba B']);
});

test('player snapshot rejects a missing step before consulting the clock', () => {
  const first = {kind:'exercise',title:'Próba A',seconds:1};
  const last = {kind:'exercise',title:'Próba B',seconds:2};
  let clockReads = 0;
  const now = () => {clockReads++; return 0;};
  assert.throws(() => new Player([first, , last], now), /Nieprawidłowy czas kroku/);
  assert.equal(clockReads, 0);
  const player = new Player([first,last], now);
  assert.equal(player.current().title, 'Próba A');
  player.next();
  assert.equal(player.current().title, 'Próba B');
});
