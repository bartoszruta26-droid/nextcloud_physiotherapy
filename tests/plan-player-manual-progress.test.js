/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Player, queue} = require('../js/plan-player-core.js');

test('elapsed timed and manual steps count as completed only after Next', () => {
    let now = 0;
    const player = new Player(queue({items: [
        {title: 'Fikcyjny A', durationSeconds: 2, restSeconds: 1},
        {title: 'Fikcyjny krok bez zegara'},
        {title: 'Fikcyjny B', durationSeconds: 3},
    ]}), () => now);
    const check = (completed, remainingTimedMs, manualRemaining) =>
        assert.deepEqual(player.progress(), {completed, total: 4, remainingTimedMs, manualRemaining});

    check(0, 6000, 1);
    player.start();
    now = 2_500;
    check(0, 4000, 1);
    assert.equal(player.state, 'elapsed');
    player.next();
    assert.equal(player.current().kind, 'rest');
    check(1, 4000, 1);
    player.start();
    now = 3_500;
    check(1, 3000, 1);
    player.next();
    player.start();
    assert.equal(player.state, 'manual');
    now = 20_000;
    check(2, 3000, 1);
    player.next();
    check(3, 3000, 0);
    player.start();
    now = 23_000;
    check(3, 0, 0);
    player.next();
    assert.equal(player.state, 'finished');
    check(4, 0, 0);
});
