/* SPDX-License-Identifier: MIT */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../apps/nextcloud_dicomplus/js/viewer.js'), 'utf8');
const start = source.indexOf(" viewport.addEventListener('wheel'");
const end = source.indexOf('\n navigation();', start);
assert.ok(start >= 0 && end > start);

function fixture() {
  const navigation = [];
  let received, time = 50, prevented = 0;
  const state = vm.runInNewContext(
    'let files=[0,1,2], index=1, drag=null, lastWheel=-Infinity;\n' + source.slice(start,end)
    + '\n({setDrag(value){drag=value;}, setIndex(value){index=value;}})',
    {viewport:{addEventListener(type, handler) {
      assert.equal(type, 'wheel');
      received = handler;
    }}, performance:{now:()=>time}, go: command => navigation.push(command)}
  );
  return {navigation, state, prevented:()=>prevented, setTime(ms){time=ms;},
    wheel(overrides={}) {
      received({deltaX:0, deltaY:12, preventDefault(){prevented++;}, ...overrides});
    },
  };
}

test('a wheel input during a pan neither changes the frame nor delays the next wheel input', () => {
  const h = fixture();
  h.state.setDrag({id:3});
  h.wheel();
  assert.deepEqual(h.navigation, []);
  assert.equal(h.prevented(), 0);
  h.state.setDrag(null);
  h.setTime(51);
  h.wheel({deltaY:-12});
  assert.deepEqual(h.navigation, ['previous']);
  assert.equal(h.prevented(), 1);
});

test('horizontal, tied-axis, and modified wheel inputs leave the next ordinary input available', () => {
  const h = fixture();
  for (const event of [
    {deltaX:20}, {deltaX:-12}, {shiftKey:true}, {ctrlKey:true}, {metaKey:true},
  ]) h.wheel(event);
  assert.deepEqual(h.navigation, []);
  assert.equal(h.prevented(), 0);
  h.wheel();
  assert.deepEqual(h.navigation, ['next']);
  assert.equal(h.prevented(), 1);
});

for (const [label, event] of [
  ['already handled', {defaultPrevented: true}],
  ['Alt-modified', {altKey: true}],
]) {
  test(label + ' wheel input does not navigate or consume the next wheel step', () => {
    const h = fixture();
    h.wheel(event);
    assert.deepEqual(h.navigation, []);
    assert.equal(h.prevented(), 0);
    h.setTime(51);
    h.wheel({deltaY: -12});
    assert.deepEqual(h.navigation, ['previous']);
    assert.equal(h.prevented(), 1);
  });
}

for (const [label, index, outbound, inbound, expected] of [
  ['first', 0, -12, 12, 'next'],
  ['last', 2, 12, -12, 'previous'],
]) {
  test(label + ' frame leaves outward wheel scrolling and does not throttle reversal', () => {
    const h = fixture();
    h.state.setIndex(index);
    h.wheel({deltaY: outbound});
    assert.equal(h.prevented(), 0);
    assert.deepEqual(h.navigation, []);
    h.setTime(51);
    h.wheel({deltaY: inbound});
    assert.equal(h.prevented(), 1);
    assert.deepEqual(h.navigation, [expected]);
  });
}
