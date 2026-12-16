/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { Player, queue } = require('../js/plan-player-core.js');

test('backtracking restores earlier manual and timed steps to the remaining progress', () => {
  let now = 0;
  const player = new Player(queue({items:[
    {title:'Fikcyjny krok A', durationSeconds:2, restSeconds:1},
    {title:'Fikcyjny krok ręczny'},
    {title:'Fikcyjny krok B', durationSeconds:3},
  ]}), () => now);
  const progress = (completed, remainingTimedMs, manualRemaining) => {
    assert.deepEqual(player.progress(), {completed, total:4, remainingTimedMs, manualRemaining});
  };

  player.next(); // rest
  player.next(); // manual
  player.next(); // last timed step
  player.start();
  now = 1500;
  progress(3, 1500, 0);

  assert.equal(player.previous(), true);
  assert.equal(player.current().title, 'Fikcyjny krok ręczny');
  assert.equal(player.state, 'ready');
  assert.equal(player.deadline, null);
  now = 10000;
  progress(2, 3000, 1);
  player.start();
  assert.equal(player.state, 'manual');
  progress(2, 3000, 1);

  assert.equal(player.previous(), true);
  assert.equal(player.current().kind, 'rest');
  assert.equal(player.state, 'ready');
  progress(1, 4000, 1);
  assert.equal(player.previous(), true);
  progress(0, 6000, 1);
  assert.equal(player.previous(), false);
  progress(0, 6000, 1);
});
