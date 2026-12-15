const test = require('node:test');
const assert = require('node:assert/strict');
const { queue, Player } = require('../js/plan-player-core.js');

test('editing the source plan does not change the current playback snapshot', () => {
  const original = {title:'Próba A', section:'Sekcja 1', notes:'Tekst próbny', durationSeconds:7};
  const plan = {items:[original, {title:'Próba B'}]};
  const player = new Player(queue(plan), () => 0);
  original.title = 'Zmienione A';
  original.notes = 'Zmieniona uwaga';
  original.durationSeconds = 11;
  plan.items.splice(1, 1, {title:'Próba C'});
  plan.items.push({title:'Próba D'});
  player.reset();
  assert.equal(player.current().title, 'Próba A');
  assert.equal(player.current().notes, 'Tekst próbny');
  assert.equal(player.remaining, 7000);
  player.next();
  assert.equal(player.current().title, 'Próba B');
  player.next();
  assert.equal(player.state, 'finished');

  const next = new Player(queue(plan), () => 0);
  assert.equal(next.current().title, 'Zmienione A');
  assert.equal(next.remaining, 11000);
});
