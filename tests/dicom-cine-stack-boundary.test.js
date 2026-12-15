/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const {Cine, nextFrame} = require('../apps/nextcloud_dicomplus/js/cine-core.js');

for (const loop of [false, true]) {
    test('CINE near the end of a synthetic stack, loop=' + loop, async () => {
        let index = 1, nextId = 0;
        const timers = new Map(), frames = [], states = [];
        const cine = new Cine({
            schedule(fn, delay) {
                assert.equal(delay, 200);
                timers.set(++nextId, fn);
                return nextId;
            },
            cancel(id) { timers.delete(id); },
            step() {
                const next = nextFrame(index, 3, loop);
                if (next === null) return false;
                frames.push(index = next);
                return true;
            },
            onState(active) { states.push(active); },
        });
        async function tick() {
            assert.equal(timers.size, 1);
            const [[id, fn]] = timers;
            timers.delete(id);
            await fn();
        }
        assert.equal(cine.start(5), true);
        await tick();
        assert.deepEqual(frames, [2]);
        await tick();
        if (loop) {
            assert.deepEqual(frames, [2, 0]);
            assert.equal(cine.active, true);
            await tick();
            assert.deepEqual(frames, [2, 0, 1]);
            cine.stop();
        } else {
            assert.deepEqual(frames, [2]);
            assert.equal(index, 2);
        }
        assert.equal(cine.active, false);
        assert.equal(timers.size, 0);
        assert.deepEqual(states, [true, false]);
    });
}
