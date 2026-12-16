/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Player} = require('../js/plan-player-core.js');

for (const state of ['running', 'paused']) {
    test(`invalid navigation leaves a ${state} step and remaining time untouched`, () => {
        let now = 100;
        const player = new Player([{title:'A', seconds:5}, {title:'B', seconds:0}], () => now);
        player.start();
        now = 2100;
        if (state === 'paused') player.pause();
        assert.equal(player.tick(), 3000);
        for (const index of [-1, 2, -0.25, 0.25, Infinity, NaN, '1', null]) {
            assert.equal(player.seek(index), false);
            assert.equal(player.index, 0);
            assert.equal(player.state, state);
            assert.equal(player.current().title, 'A');
            assert.equal(player.tick(), 3000);
        }
        now = 3100;
        assert.equal(player.tick(), state === 'paused' ? 3000 : 2000);
        if (state === 'paused') {
            player.start();
            assert.equal(player.tick(), 3000);
        }
        assert.equal(player.seek(1), true);
        assert.equal(player.current().title, 'B');
        assert.equal(player.state, 'ready');
        assert.equal(player.tick(), 0);
        player.start();
        assert.equal(player.state, 'manual');
        player.next();
        assert.equal(player.state, 'finished');
    });
}
