/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const clock = require('../js/player-clock-draft.js');
const {create} = require('../js/player-session-draft.js');

test('a delayed clock tick announces only its current step, not a skipped step', () => {
  const spoken = [], stops = [];
  const player = create(clock, {
    speak(label) { spoken.push(label); },
    cancel() { stops.push('cancel'); },
  }, ['Próba A','Próba B','Próba C'].map(label => ({label,duration:100})));
  player.start();
  player.tick(210);
  assert.deepEqual(player.snapshot(), {steps:[100,100,100],index:2,remaining:90,phase:'running'});
  assert.deepEqual(spoken,['Próba A','Próba C']);
  assert.deepEqual(stops,[]);
  player.tick(90);
  assert.equal(player.snapshot().phase,'finished');
  assert.deepEqual(spoken,['Próba A','Próba C']);
  assert.deepEqual(stops,['cancel']);
});

test('the optional speech adapter does not change the clock state', () => {
  const steps = [{label:'A',duration:4},{label:'B',duration:6}];
  const quiet = create(clock,null,steps);
  const voiced = create(clock,{speak(){},cancel(){}},steps);
  for(const [method,value] of [['start'],['tick',2],['pause'],['tick',30],
                               ['start'],['tick',7],['tick',1],['tick',20]]) {
    quiet[method](value);
    voiced[method](value);
    assert.deepEqual(quiet.snapshot(),voiced.snapshot(),method);
  }
  assert.deepEqual(quiet.snapshot(), {steps:[4,6],index:1,remaining:0,phase:'finished'});
});
