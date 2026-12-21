/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Player,queue} = require('../js/plan-player-core.js');

test('replacing or editing the exercise index cannot make a selector land on a rest step', () => {
    const plan = {items:[
        {title:'Próba A',durationSeconds:5,restSeconds:3,sets:2},
        {title:'Próba B',durationSeconds:7},
    ]};
    let now = 0;
    const player = new Player(queue(plan), () => now);
    assert.deepEqual(player.exerciseStarts, [0,4]);
    player.start();
    now = 2000;
    assert.equal(player.tick(), 3000);
    assert.equal(Reflect.set(player, 'exerciseStarts', [1,3]), false);
    assert.equal(Reflect.set(player.exerciseStarts, 1, 3), false);
    assert.equal(player.state, 'running');
    assert.equal(player.remaining, 3000);

    assert.equal(player.selectExercise(1), true);
    assert.equal(player.current().kind, 'exercise');
    assert.equal(player.current().title, 'Próba B');
    assert.equal(player.remaining, 7000);
    assert.equal(player.state, 'ready');
    assert.equal(player.selectExercise(0), true);
    assert.equal(player.current().set, 1);
    assert.equal(player.current().title, 'Próba A');
});
