/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {queue, Player} = require('../js/plan-player-core.js');

test('players opened from one generated queue keep independent snapshots and positions', () => {
  const item = (title, notes, durationSeconds) => Object.freeze({
    exerciseId:'fictional-shared-id', title, notes, durationSeconds
  });
  const steps = queue({items:[item('A','Pierwsza uwaga',8), item('B','Druga uwaga',13)]});
  const first = new Player(steps, () => 0);
  const second = new Player(steps, () => 0);
  steps[0].notes = 'Zmieniona kolejka';
  steps[1].seconds = 99;
  steps.reverse();
  first.next();
  assert.equal(first.current().title, 'B');
  assert.equal(first.current().notes, 'Druga uwaga');
  assert.equal(first.remaining, 13000);
  assert.equal(second.current().title, 'A');
  assert.equal(second.current().notes, 'Pierwsza uwaga');
  assert.equal(second.remaining, 8000);
  first.reset();
  assert.equal(first.current().title, 'A');
  const reopened = new Player(steps, () => 0);
  assert.equal(reopened.current().title, 'B');
  assert.equal(reopened.remaining, 99000);
});
