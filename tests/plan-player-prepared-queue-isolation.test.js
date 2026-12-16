/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { queue, Player } = require('../js/plan-player-core.js');

function prepared() {
  return queue({ items: [
    { title: 'Próba A', notes: 'Pierwsza uwaga', durationSeconds: 7 },
    { title: 'Próba B', durationSeconds: 11 },
  ] });
}

test('changing a prepared queue cannot rewrite a player already holding its snapshot', () => {
  const steps = prepared();
  const running = new Player(steps, () => 0);
  running.start();
  steps[0].title = 'Zmieniona próba A';
  steps[0].notes = 'Zmieniona uwaga';
  steps[0].seconds = 13;
  steps.splice(1, 1, { kind: 'exercise', title: 'Próba C', seconds: 5 });

  assert.equal(running.current().title, 'Próba A');
  assert.equal(running.current().notes, 'Pierwsza uwaga');
  assert.equal(running.progress().remainingTimedMs, 18000);
  running.next();
  assert.equal(running.current().title, 'Próba B');

  const reopened = new Player(steps, () => 0);
  assert.equal(reopened.current().title, 'Zmieniona próba A');
  assert.equal(reopened.progress().remainingTimedMs, 18000);
  reopened.next();
  assert.equal(reopened.current().title, 'Próba C');
  assert.equal(reopened.remaining, 5000);
});

test('two players started from one prepared queue do not share their step objects', () => {
  const steps = prepared();
  const left = new Player(steps, () => 0);
  const right = new Player(steps, () => 0);
  assert.notStrictEqual(left.current(), steps[0]);
  assert.notStrictEqual(right.current(), left.current());
  left.current().notes = 'Inna uwaga w lewej próbie';
  left.next();

  assert.equal(right.current().title, 'Próba A');
  assert.equal(right.current().notes, 'Pierwsza uwaga');
  assert.equal(steps[0].notes, 'Pierwsza uwaga');
});
