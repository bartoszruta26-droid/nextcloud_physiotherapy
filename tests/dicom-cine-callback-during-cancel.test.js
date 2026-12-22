/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { Cine } = require('../apps/nextcloud_dicomplus/js/cine-core.js');

for (const cancelThrows of [false, true]) {
    test(`CINE discards a callback arriving inside cancel (cancel throws: ${cancelThrows})`, async () => {
        const callbacks = [], states = [], cancellations = [];
        let steps = 0, delivered;
        const cine = new Cine({
            schedule(fn) { return callbacks.push(fn) - 1; },
            cancel(handle) {
                cancellations.push(handle);
                delivered = callbacks[handle]();
                if (cancelThrows) throw Error('synthetic timer cancellation failure');
            },
            step() { steps++; return false; },
            onState(value) { states.push(value); },
        });
        assert.equal(cine.start(5), true);
        cine.stop();
        await delivered;
        assert.equal(steps, 0);
        assert.equal(cine.timer, null);
        assert.equal(cine.active, false);
        assert.deepEqual(cancellations, [0]);
        assert.deepEqual(states, [true, false]);

        assert.equal(cine.start(5), true);
        await callbacks[1]();
        assert.equal(steps, 1);
        assert.equal(cine.active, false);
        assert.deepEqual(states, [true, false, true, false]);
    });
}
