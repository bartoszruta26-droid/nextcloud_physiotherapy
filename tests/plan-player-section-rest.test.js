/* SPDX-License-Identifier: MIT */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {queue} = require('../js/plan-player-core.js');

test('a transition takes its technical rest value from the step that ended', () => {
    const groups = [
        {title:'A', section:'Pierwsza', sets:1, durationSeconds:0, restSeconds:0},
        {title:'B', section:'Druga', sets:2, durationSeconds:2, restSeconds:4},
        {title:'C', section:'Trzecia', sets:1, durationSeconds:1, restSeconds:9},
    ].map(Object.freeze);
    const steps = queue({items: Object.freeze(groups)});
    assert.deepEqual(steps.map(x => [x.kind, x.title, x.seconds, x.set]), [
        ['exercise', 'A', 0, 1],
        ['exercise', 'B', 2, 1],
        ['rest', 'Odpoczynek', 4, 1],
        ['exercise', 'B', 2, 2],
        ['rest', 'Odpoczynek', 4, 2],
        ['exercise', 'C', 1, 1],
    ]);
    assert.deepEqual(steps.filter(x => x.kind === 'exercise').map(x => x.section),
        ['Pierwsza', 'Druga', 'Druga', 'Trzecia']);
});
