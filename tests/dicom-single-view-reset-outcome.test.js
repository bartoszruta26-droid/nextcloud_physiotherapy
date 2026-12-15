/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const src = fs.readFileSync(path.join(__dirname,'../apps/nextcloud_dicomplus/js/viewer.js'),'utf8');
const reset = src.split('\n').find(line => /^\s*function reset\(\)/.test(line));
assert.ok(reset, 'expected single-view reset');

for (const state of ['no-preview','draw-failed','draw-succeeded']) {
  test('single viewport reset: ' + state, () => {
    const calls = [];
    const viewport = {scrollLeft:41, scrollTop:72};
    const windowChoice = {value:'auto'}, center = {value:'initial'}, width = {value:'initial'};
    const ctx = vm.createContext({viewport,windowChoice,center,width,zoom:{value:'4'},
      image:state==='no-preview' ? null : {center:8,width:16,windows:[{}]},
      draw(){ calls.push('draw'); return state==='draw-succeeded'; },
      fit(){ calls.push('fit'); },
    });
    const output = vm.runInContext(
      "let invert=true,rotation=90,flipX=true,flipY=true,scale=4;\n" + reset + "\nreset()", ctx
    );
    if (state==='no-preview') {
      assert.equal(output,undefined);
      assert.deepEqual(calls,[]);
      assert.equal(center.value,'initial');
    } else {
      assert.equal(output,state==='draw-succeeded');
      assert.equal(windowChoice.value,'0');
      assert.equal(center.value,8);
      assert.equal(width.value,16);
      assert.deepEqual(calls,state==='draw-succeeded' ? ['draw','fit'] : ['draw']);
    }
    assert.deepEqual(viewport,state==='draw-succeeded' ? {scrollLeft:0,scrollTop:0}
      : {scrollLeft:41,scrollTop:72});
  });
}
