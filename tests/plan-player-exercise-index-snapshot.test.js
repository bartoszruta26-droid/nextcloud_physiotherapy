/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const {Player, queue} = require('../js/plan-player-core.js');

function fixture() {
  const item = (note, sets) => ({
    exerciseId: 'fictional-repeat', title: 'Próba', notes: note, sets,
    durationSeconds: 2, restSeconds: 1,
  });
  return new Player(queue({items: [item('Migawka pierwsza', 2), item('Migawka druga', 1)]}), () => 0);
}

test('repeated exercise identities are still separate destinations; rest keeps the previous ordinal', () => {
  const player = fixture();
  const receipts = [];
  for (let i = 0; i < 5; i++) {
    receipts.push([player.current().kind, player.exerciseIndex()]);
    player.next();
  }
  assert.deepEqual(receipts, [['exercise', 0], ['rest', 0], ['exercise', 0], ['rest', 0], ['exercise', 1]]);
  assert.equal(player.exerciseIndex(), -1);
  assert.equal(player.selectExercise(1), true);
  assert.equal(player.index, 4);
  assert.equal(player.current().notes, 'Migawka druga');
  assert.equal(player.selectExercise(0), true);
  assert.equal(player.current().notes, 'Migawka pierwsza');
});

test('the prepared exercise index cannot be overwritten or point into a rest step', () => {
  const player = fixture();
  assert.equal(Reflect.set(player, 'exerciseStarts', [1, 3]), false);
  assert.equal(Reflect.set(player.exerciseStarts, 1, 3), false);
  assert.deepEqual(player.exerciseStarts, [0, 4]);
  assert.equal(player.selectExercise(1), true);
  assert.equal(player.current().kind, 'exercise');
  assert.equal(player.exerciseIndex(), 1);
});
