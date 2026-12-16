/* SPDX-License-Identifier: MIT */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const stack = require('../apps/nextcloud_dicomplus/js/stack-navigation.js');

const source = fs.readFileSync(path.join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const from = source.indexOf(" viewport.addEventListener('keydown'");
const to = source.indexOf(" viewport.addEventListener('pointerdown'", from);
assert.ok(from >= 0 && to > from);

function keyboard() {
    let handler;
    const calls = [];
    const viewport = {addEventListener(type, callback) {
        assert.equal(type, 'keydown');
        handler = callback;
    }};
    vm.runInNewContext('const image = null;\n' + source.slice(from,to), {
        viewport, PhysioDicomStack:stack, go(command){ calls.push(command); },
    });
    return {
        calls,
        key(key, overrides = {}) {
            let prevented = 0;
            handler({target:viewport,key,preventDefault(){prevented++;},...overrides});
            return prevented;
        },
    };
}

test('single viewer does not consume stack keys from a different focus target', () => {
    const h = keyboard();
    for (const key of ['PageUp','PageDown','Home','End','ArrowLeft','ArrowRight']) {
        assert.equal(h.key(key,{target:{id:'synthetic-child-control'}}),0,key);
    }
    assert.deepEqual(h.calls,[]);
});

test('single viewer handles the same stack keys on the viewport, except cancelled events', () => {
    const h = keyboard();
    assert.equal(h.key('Home',{defaultPrevented:true}),0);
    for (const key of ['PageUp','PageDown','Home','End','ArrowLeft','ArrowRight']) {
        assert.equal(h.key(key),1,key);
    }
    assert.deepEqual(h.calls,['previous','next','first','last','previous','next']);
});
