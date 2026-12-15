const test = require('node:test');
const assert = require('node:assert/strict');
const workspace = require('../apps/nextcloud_dicomplus/js/viewport-workspace-draft.js');
test('valid layouts and independent viewport state', () => {
    for (const n of [1,2,4]) assert.equal(workspace.create(n).views.length,n);
    const original = workspace.create(4);
    const next = workspace.scroll(workspace.select(original,2),5,10);
    assert.deepEqual(next.views.map(v=>v.slice),[0,0,5,0]);
    assert.deepEqual(original.views.map(v=>v.slice),[0,0,0,0]);
});
test('reject invalid layouts and indices', () => {
    assert.throws(()=>workspace.create(3),RangeError);
    assert.throws(()=>workspace.select(workspace.create(1),1),RangeError);
    assert.throws(()=>workspace.scroll(workspace.create(1),10,10),RangeError);
    assert.throws(()=>workspace.scroll(workspace.create(1),0,0),RangeError);
});
