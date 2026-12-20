/* SPDX-License-Identifier: MIT */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { createCopyFlow } = require('../js/plan-copy.js');

test('two isolated editors can finish copies in reverse order without exchanging their snapshots', async () => {
    const source = 'a'.repeat(32);
    function fixture(label, digit) {
        const id = digit.repeat(32);
        const snapshot = {
            id, revision: 1, title: label, description: '',
            items: [{ exerciseId: source, title: label, notes: '', section: '',
                      sets: 1, repetitions: 0, durationSeconds: 0, restSeconds: 0 }],
        };
        let release, requests = 0;
        const opened = [];
        const flow = createCopyFlow({
            duplicate(sourceId) {
                assert.equal(sourceId, source);
                requests++;
                return new Promise(resolve => { release = resolve; });
            },
            reload: async () => [snapshot],
            editorStamp: () => 1,
            mayOpen: () => true,
            open: plan => opened.push(plan),
        });
        return {flow, snapshot, opened, requests: () => requests, finish: () => release({id})};
    }

    const first = fixture('Próba A', 'b'), second = fixture('Próba B', 'c');
    const pendingA = first.flow.copy(source);
    const pendingB = second.flow.copy(source);
    assert.deepEqual([first.requests(), second.requests()], [1, 1]);
    second.finish();
    assert.equal(await pendingB, 'opened');
    assert.deepEqual(second.opened, [second.snapshot]);
    assert.deepEqual(first.opened, []);
    assert.equal(await first.flow.copy(source), 'busy');
    first.finish();
    assert.equal(await pendingA, 'opened');
    assert.deepEqual(first.opened, [first.snapshot]);
    assert.deepEqual(second.opened, [second.snapshot]);
});
