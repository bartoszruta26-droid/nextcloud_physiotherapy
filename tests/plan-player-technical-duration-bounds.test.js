/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { queue, Player } = require('../js/plan-player-core.js');

// Synthetic playback bounds only; these durations are not exercise advice.
test('exercise and rest seconds have distinct inclusive bounds', () => {
  const next = {title:'Fikcyjny krok B', durationSeconds:0};
  const first = {title:'Fikcyjny krok A', durationSeconds:86400, restSeconds:3600};
  const steps = queue({items:[first,next]});
  assert.deepEqual(steps.map(({kind,seconds})=>[kind,seconds]),
    [['exercise',86400],['rest',3600],['exercise',0]]);
  const player = new Player(steps,()=>0);
  assert.deepEqual(player.progress(), {completed:0,total:3,remainingTimedMs:90000000,manualRemaining:1});
  for (const [field,value] of [['durationSeconds',86401],['restSeconds',3601]]) {
    assert.throws(()=>queue({items:[{...first,[field]:value},next]}),/Nieprawidłowy parametr/);
  }
});

for (const field of ['sets','repetitions','durationSeconds','restSeconds']) {
  test(field+' defaults only when omitted, never for explicit null', () => {
    const item = {title:'Próba'};
    const [step] = queue({items:[item]});
    assert.equal(step.seconds,0);
    assert.equal(step.sets,1);
    assert.equal(step.repetitions,0);
    for(const invalid of [null, false, '0', 0.1, -1]) {
      assert.throws(()=>queue({items:[{...item,[field]:invalid}]}),/Nieprawidłowy parametr/);
    }
  });
}
