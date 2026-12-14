/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Player, queue} = require('../js/plan-player-core.js');

test('repeated pauses preserve the accumulated active time of a step', () => {
    let now = 100;
    const player = new Player(queue({items: [{title: 'A', durationSeconds: 7}]}), () => now);
    player.start();
    now += 1_000;
    player.pause();
    assert.equal(player.remaining, 6_000);
    now += 50_000;
    assert.equal(player.tick(), 6_000);
    player.start();
    now += 2_500;
    player.pause();
    assert.equal(player.remaining, 3_500);
    now += 100_000;
    player.start();
    now += 3_499;
    assert.equal(player.tick(), 1);
    assert.equal(player.state, 'running');
    now += 1;
    assert.equal(player.tick(), 0);
    assert.equal(player.state, 'elapsed');
    assert.equal(player.index, 0);
});

test('moving forward or backward discards the previous clock deadline', () => {
    let now = 0;
    const player = new Player(queue({items: [
        {title: 'A', durationSeconds: 3},
        {title: 'B', durationSeconds: 6}
    ]}), () => now);
    player.start();
    now = 2_000;
    player.next();
    now = 100_000;
    assert.equal(player.tick(), 6_000);
    assert.equal(player.state, 'ready');
    assert.equal(player.deadline, null);
    player.start();
    now += 1_000;
    assert.equal(player.tick(), 5_000);
    assert.equal(player.previous(), true);
    assert.equal(player.tick(), 3_000);
    assert.equal(player.deadline, null);
});
