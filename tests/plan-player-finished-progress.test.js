/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const test = require('node:test');
const {queue, Player} = require('../js/plan-player-core.js');

function fixture() {
  let now = 0;
  const p = new Player(queue({items: [
    {title:'Próba A'},
    {title:'Próba B', durationSeconds:5},
  ]}), () => now);
  return {p, advance(ms) {now += ms;}};
}

test('an elapsed last step becomes complete only by Next and stays complete until a new action', () => {
  const {p, advance} = fixture();
  p.start();
  p.next();
  p.start();
  advance(5000);
  assert.deepEqual(p.progress(), {completed:1, total:2, remainingTimedMs:0, manualRemaining:0});
  assert.equal(p.state, 'elapsed');
  p.next();
  p.next();
  p.start();
  assert.equal(p.restart(), false);
  assert.equal(p.current(), null);
  assert.equal(p.state, 'finished');
  assert.deepEqual(p.progress(), {completed:2, total:2, remainingTimedMs:0, manualRemaining:0});
});

test('Previous from a finished plan restores just the last step with a fresh countdown', () => {
  const {p, advance} = fixture();
  p.next();
  p.start();
  advance(5000);
  p.tick();
  p.next();
  advance(120000);
  assert.equal(p.previous(), true);
  assert.equal(p.current().title, 'Próba B');
  assert.equal(p.state, 'ready');
  assert.equal(p.deadline, null);
  assert.deepEqual(p.progress(), {completed:1, total:2, remainingTimedMs:5000, manualRemaining:0});
  p.start();
  advance(13);
  assert.equal(p.tick(), 4987);
});
